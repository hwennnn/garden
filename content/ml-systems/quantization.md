---
title: Quantization
description: Storing model tensors in fewer bits cuts bytes moved per token, and methods like LLM.int8(), SmoothQuant, GPTQ, and AWQ handle the accuracy cost differently.
tags: [ml-systems]
date: 2026-10-26
---

Quantization stores a model's numbers in fewer bits, plus a scale to convert them back. Fewer bytes per weight means less memory and less data to move on every token, at the cost of some rounding error.

When decode speed is limited by reading weights from memory (see [[gpu-systems|GPU Systems]]), fewer bytes per weight is the most direct fix.

## How much it saves

A 7-billion-parameter model's weights take:

| Format | Bytes per weight | Weights |
|---|---|---|
| 16-bit | 2 | 14 GB |
| 8-bit | 1 | 7 GB |
| 4-bit | 0.5 | 3.5 GB, plus a little for scales |

**Post-training quantization (PTQ)** converts a model that is already trained, with no further task training. Some methods still run a small calibration set through the model to pick scales.

## A worked example: why outliers hurt

A simple 8-bit scheme takes the largest absolute value in a group, maps it to 127, and rounds everything else onto that grid.

Values [0.5, −1.2, 3.0]:

- scale = 3.0 / 127 ≈ 0.0236
- stored as [21, −51, 127]
- read back as [0.496, −1.205, 3.0], very close.

Now add one outlier, 60.0, to the same group:

- scale = 60 / 127 ≈ 0.472
- stored as [1, −3, 6, 127]
- read back as [0.47, −1.42, 2.83, 60.0]. The small values lost most of their precision.

Large language models have a few feature dimensions with very large values like this. That is the main problem the methods below work around.

### How many weights share a scale

One scale for a whole matrix is cheap to store, but one outlier hurts every value. **Per-channel** quantization gives each channel of the matrix its own scale, and **group-wise** quantization gives one to each small block of weights. More scales reduce error and take extra memory. For 4-bit weights with one 16-bit scale per 128 weights, the scales add $16 / 128 = 0.125$ bits per weight, for 4.125 bits total.

Integer formats spread their values evenly. Floating-point formats such as FP8 place values closer together near zero and farther apart at large magnitudes. FP8 has two encodings: E4M3 has more bits for precision, and E5M2 covers a wider range.

## What gets quantized

**Activations** are the intermediate vectors computed from each input. Unlike weights, they change with every request.

| Scheme | What is stored small | Main benefit |
|---|---|---|
| W4A16 or W8A16 | Weights in 4 or 8 bits; activations stay 16-bit | Less weight traffic during decode |
| W8A8 | Weights and activations in 8 bits | Less traffic, plus faster 8-bit math on supported hardware |
| Quantized KV cache | Stored keys and values, for example in FP8 | More tokens or more requests fit in memory |

Weight-only quantization helps most when decode is waiting on memory. The runtime still converts the weights back for the multiplication, and the math itself is not done in 4 bits. When prefill is limited by math, quantizing both weights and activations lets the GPU use faster low-precision arithmetic. You can choose the format of the [[kv-cache|KV cache]] independently. An FP8 cache halves the bytes of a 16-bit cache, ignoring scales.

### When activation scales are chosen

**Static** quantization runs sample inputs through the model beforehand and fixes the activation scales. **Dynamic** quantization measures each input's activations while running. Dynamic scales adapt to the current input but add work to every pass.

**Quantization-aware training** goes further: it simulates rounding during additional training so the model learns to tolerate it. It usually keeps more accuracy than converting a finished model, but it costs training time.

## Methods

| Method | What it does | Typical use |
|---|---|---|
| LLM.int8() | 8-bit matrix multiply for most values; the few outlier dimensions go through a 16-bit multiply | Load a big 16-bit model in 8 bits, about half the memory |
| SmoothQuant | An offline, mathematically equivalent rescaling that moves the hard-to-quantize range from activations into weights | 8-bit weights and 8-bit activations |
| GPTQ | One-shot weight quantization using approximate second-order information, layer by layer | Weights down to 3 or 4 bits |
| AWQ | Finds the roughly 1% of weight channels that matter most by looking at activations, and scales them up to protect them | 4-bit weight-only models |

A method name alone does not mean a model will run. The packed format, scale type and group size must match what your runtime and hardware support.

## Not the same as distillation or speculation

- Quantization changes how numbers are **stored**.
- [[model-adaptation|Distillation]] trains a new, smaller **model**.
- Speculative decoding changes how tokens are **generated** at request time.

They can be combined, for example a distilled model that is then quantized and served with speculation. Test each step on its own, or you cannot tell which one caused a quality drop.

> [!important]
> Treat quantization as its own change: same model, same evaluation set, one variable.

## Sources

- [LLM.int8()](https://arxiv.org/abs/2208.07339)
- [SmoothQuant](https://arxiv.org/abs/2211.10438)
- [GPTQ](https://arxiv.org/abs/2210.17323)
- [AWQ](https://arxiv.org/abs/2306.00978)
- [FP8 Formats for Deep Learning](https://arxiv.org/abs/2209.05433)
- [Introduction to Quantization on PyTorch](https://pytorch.org/blog/introduction-to-quantization-on-pytorch/)
- [vLLM quantization](https://docs.vllm.ai/en/latest/features/quantization/)
- [vLLM quantized KV cache](https://docs.vllm.ai/en/latest/features/quantization/quantized_kvcache/)
