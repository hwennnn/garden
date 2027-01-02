---
title: Attention
tags: [ml-systems]
date: 2026-10-26
description: Scaled dot-product attention is a weighted read of values, with one head or several, masked so a decoder cannot see the future.
---

Attention lets each token in a sequence look at the other tokens and pull in a weighted mix of what they carry. It is how the vectors from [[Tokens and Embeddings]] share information, and it is the reason a [[KV Cache]] exists.

Each token makes three vectors:

- a **query**: what am I looking for?
- a **key**: what do I contain?
- a **value**: what do I hand over if picked?

The output for a token is a weighted sum of all the values. A value gets a big weight when its key matches the query well.

## How one attention step works

```mermaid
flowchart LR
  Q[query] --> S["score = q · k / sqrt(d_k)"]
  K[keys] --> S
  S --> M["mask future positions (decoder only)"]
  M --> SM[softmax over keys]
  SM --> W[weights]
  W --> O[weighted sum of values]
  V[values] --> O
```

1. Score the query against every key with a dot product.
2. Divide each score by the square root of the key size, $d_k$.
3. Turn the scores into weights with a softmax, so they are positive and sum to 1.
4. Mix the values using those weights.

Why divide? For large $d_k$, dot products get big. Big scores push softmax into a region where the gradients are tiny, so learning slows down. Scaling keeps the scores small. PyTorch's `scaled_dot_product_attention` uses $1/\sqrt{E}$ by default, where $E$ is the last dimension of the query.

In matrix form, all queries form $Q$, keys form $K$, values form $V$:

$$
\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
$$

## A tiny worked example

Take $d_k = 2$, one query and two tokens:

| | key | value |
|---|---|---|
| token 1 | [1, 0] | [10, 0] |
| token 2 | [0, 1] | [0, 10] |

The query is [1, 0].

- Scores: $1/\sqrt{2} \approx 0.71$ for token 1, and 0 for token 2.
- Softmax: $e^{0.71} \approx 2.03$ and $e^0 = 1$, so the weights are about 0.67 and 0.33.
- Output: $0.67 \cdot [10, 0] + 0.33 \cdot [0, 10] \approx [6.7, 3.3]$.

The query matched token 1 better, so the output leans toward token 1's value.

You can do several tokens at once by stacking their queries into rows of a matrix. Suppose three prompt tokens need attention, and each vector has 2 numbers. Then $Q$, $K$ and $V$ are each $3 \times 2$. The product $QK^\top$ is $3 \times 3$: row 2, column 1 is the score of token 2's query against token 1's key. After masking and softmax, multiplying by $V$ gives a $3 \times 2$ output, one new vector per token. In a later decode step, a single new query makes this $1 \times 4$ if four tokens are stored. See [[inference-flops|Counting Inference FLOPs]] for the operation counts.

## Masks: who may look at whom

A decoder writes text left to right, so a token must not see tokens after it. Before the softmax, those scores are set to $-\infty$. After softmax, their weights become exactly 0.

- **Decoder self-attention:** masked, each token sees itself and earlier tokens.
- **Encoder self-attention:** no mask, every token sees every token.
- **Encoder-decoder attention:** queries come from the decoder, keys and values come from the encoder output, so each decoder token can read the whole input.

## Several heads

One attention step gives one way of mixing. Multi-head attention runs several smaller attention steps side by side, each with its own learned projections of Q, K and V. The results are joined and passed through one more projection. Different heads can learn different relations.

The original Transformer uses 8 heads with $d_{model} = 512$, so each head works on $512 / 8 = 64$ dimensions. Because each head is smaller, the total cost is about the same as one full-width head.

## Why long sequences hurt

There is one score for every pair of positions. A 1,000-token sequence has $1{,}000 \times 1{,}000 = 1$ million scores per head, per layer. Double the length and you get 4 million. Time and memory grow with the square of the sequence length.

FlashAttention computes the exact same result but splits the work into tiles that fit in fast on-chip SRAM. It does fewer reads and writes to the GPU's large, slower high-bandwidth memory (HBM). The math does not change; the memory traffic drops. See [[GPU Systems]] for why traffic matters, and [[Transformers]] for where attention sits in a full block.

> [!important]
> Attention cost grows with the square of sequence length. That one fact drives most of the tricks in serving: caching keys and values, tiled kernels, and sharing key-value heads.

## Sources
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [Attention Is All You Need, HTML](https://arxiv.org/html/1706.03762v7)
- [scaled_dot_product_attention](https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html)
- [softmax](https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.softmax.html)
- [FlashAttention](https://arxiv.org/abs/2205.14135)
