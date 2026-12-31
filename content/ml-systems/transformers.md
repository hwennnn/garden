---
title: Transformers
tags: [ml-systems]
date: 2026-10-26
description: A Transformer stacks masked attention and a feed-forward map with residuals, and a decoder predicts the next symbol.
---

A Transformer is a neural network that mixes information across a sequence with [[Attention]] instead of recurrence. Modern language models use only its decoder half, which predicts the next token from the tokens before it.

That decoder-only shape is what [[KV Cache]] and [[Production Serving]] are built around.

## The original encoder-decoder

The 2017 model translates text. The encoder turns the input tokens into a sequence of vectors. The decoder then writes output tokens one at a time, and each step can read the tokens it already wrote. Both stacks have 6 layers with a model width of 512.

Each encoder layer has two sub-layers:

1. **Multi-head self-attention**, which lets every position read every other position.
2. **A feed-forward network**: two linear maps with a ReLU between them, applied to each position on its own. Each layer has its own weights.

Each decoder layer adds a third sub-layer that attends over the encoder output. Its self-attention is also masked, so position $i$ can only see itself and earlier positions. It can't peek at tokens it hasn't written yet.

Every sub-layer is wrapped in a residual connection, and layer normalization follows the add: $\mathrm{LayerNorm}(x + \mathrm{Sublayer}(x))$. [Layer normalization](https://arxiv.org/abs/1607.06450) rescales a vector using its own mean and variance, then applies a learned scale and shift.

Attention alone has no sense of order, so position must be added. The paper adds sinusoidal position encodings to the token embeddings. Learned position embeddings gave nearly identical results.

## The GPT decoder

GPT (2018) keeps only the decoder and trains it as a language model: predict the next token from the previous ones. It is a 12-layer decoder-only Transformer with masked self-attention.

```mermaid
flowchart TD
  tok["token embeddings + learned position embeddings"] --> a
  subgraph block["decoder block, repeated N times"]
    a["masked self-attention"] --> ra["add residual"]
    ra --> f["feed-forward"]
    f --> rf["add residual"]
  end
  rf --> out["softmax over the tied embedding matrix"]
  out --> next["next-token probabilities"]
```

The output reuses the token embedding matrix, so the same weights map tokens in and scores out.

GPT-2 follows the same design with two changes. Layer normalization moves to the input of each sub-block, and an extra normalization is added after the final block. Its largest model has:

| Setting | Value |
|---|---|
| Parameters | 1.5 billion |
| Layers | 48 |
| Model width | 1,600 |
| Context | 1,024 tokens |
| Vocabulary | 50,257 |

## What serving inherits

**Generation is serial.** Token $t$ does not exist until every token before it does. So making $K$ new tokens takes $K$ model runs, one after another. [Speculative decoding](https://arxiv.org/abs/2211.17192) starts from this limit.

**Activations grow with the model.** The residual stream carries one vector of model width per position through every block. Activation memory grows with layers, positions and that width.

**The feed-forward layer is dense.** Every position uses the same two matrices. [[Mixture of Experts]] changes this so different tokens use different feed-forward weights.

[[GPU Systems]] covers how these repeated matrix products meet device memory.

## Sources

- [Attention Is All You Need](https://arxiv.org/html/1706.03762v7)
- [Improving Language Understanding by Generative Pre-Training](https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf)
- [Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)
- [Better language models and their implications](https://openai.com/index/better-language-models/)
- [Layer Normalization](https://arxiv.org/abs/1607.06450)
- [LayerNorm in PyTorch](https://docs.pytorch.org/docs/stable/generated/torch.nn.LayerNorm.html)
- [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192)
