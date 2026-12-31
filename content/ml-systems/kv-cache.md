---
title: KV Cache
tags: [ml-systems]
date: 2026-10-26
description: Autoregressive decoding stores keys and values so each new token can reuse the positions already computed.
---

The KV cache stores the keys and values of tokens a decoder has already seen, so each new token only computes its own. Without it, every step of generation would redo [[Attention]] work for the whole sequence so far.

## Why it works

A decoder makes one token per step, and $K$ new tokens take $K$ steps in a row. At each step, the new token's query is scored against the keys of all earlier tokens and mixes their values.

The keys and values of earlier tokens never change during serving. They depend only on those tokens and on weights that are frozen. So we compute them once, keep them, and on each step append one new key and one new value per layer.

```mermaid
flowchart LR
  T[new token] --> P[compute its q, k, v]
  P -->|append k, v| C[(KV cache)]
  C -->|all earlier k, v| A[attention with new q]
  P -->|q| A
  A --> N[next token]
  N --> T
```

## How big is it?

There is one key and one value for every token, in every layer. With full multi-head attention, each is as wide as the hidden size. Per token:

$$
\text{bytes per token} = 2 \times \text{hidden size} \times \text{layers} \times \text{bytes per number}
$$

Worked example, a 13B-parameter OPT model with 16-bit numbers:

- $2 \times 5120 \times 40 \times 2 = 819{,}200$ bytes, about 800 KB per token.
- OPT can generate up to 2,048 tokens, so one request can need about 1.6 GB.
- A GPU with tens of GB can then hold only a few tens of such requests, even if all memory went to the cache.

So the cache, not the weights, often limits how many requests run at once. It grows with prompt length and reply length. Parameter count alone does not tell you its size.

## Paging the cache

If each request reserves one contiguous region for its maximum length, most of it sits empty. Existing systems lose memory three ways: slots reserved for future tokens, internal fragmentation, and external fragmentation between regions. Identical prefixes are also stored twice.

PagedAttention borrows paging from operating systems. The cache is cut into small fixed-size blocks, allocated on demand, and they need not be next to each other. Since all blocks have the same size, there is no external fragmentation. Requests with the same leading tokens can share blocks.

The vLLM system built on this reports near-zero cache waste and 2–4× higher throughput at the same latency than FasterTransformer and Orca, with bigger gains on longer sequences. In the original vLLM kernel, the key cache and value cache live in separate blocks. (Its design doc warns it no longer matches today's code.)

## Fewer key-value heads

Another way to shrink the cache is to store fewer keys and values.

- **Multi-head attention (MHA):** each query head has its own key and value head.
- **Multi-query attention (MQA):** all query heads share one key-value head. Decoding gets much faster, but quality can drop.
- **Grouped-query attention (GQA):** query heads are split into groups, and each group shares one key-value head.

GQA models converted from multi-head checkpoints reach quality close to MHA at a speed close to MQA. The cache size follows the number of key-value heads. If every 4 query heads shared one key-value head, the cache would be 4 times smaller. For a model shaped like the OPT example above, that is about 200 KB per token instead of 800 KB.

[[GPU Systems]] explains why these bytes matter for speed. [[Inference Scheduling]] decides which requests may grow their cache on the next step, and [[Production Serving]] has to delay or refuse work when no blocks are left.

> [!important]
> KV cache size = 2 × hidden size × layers × bytes per number, per token. Multiply by tokens and live requests before you decide how many requests a GPU can hold.

## Sources
- [Orca, OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/yu)
- [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192)
- [PagedAttention](https://arxiv.org/abs/2309.06180)
- [Paged Attention](https://docs.vllm.ai/en/latest/design/paged_attention/)
- [GQA](https://arxiv.org/abs/2305.13245)
- [Attention Is All You Need](https://arxiv.org/html/1706.03762v7)
