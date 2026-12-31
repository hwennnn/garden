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
