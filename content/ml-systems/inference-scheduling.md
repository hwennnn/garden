---
title: Inference Scheduling
tags: [ml-systems]
date: 2026-10-26
description: Iteration-level scheduling, paged caches, and IO-aware attention each remove a different limit on serving.
---

Inference scheduling decides which requests share the GPU at each step of text generation. A decoder makes one token per step, and requests need very different numbers of steps, so the choice of who runs when sets both latency and throughput.

## The problem with fixed batches

Older serving systems picked a batch of requests and ran it to the end. The batch could not change while it ran:

- A request that finished early could not return to its caller.
- A request that arrived mid-run waited until the whole batch finished.

## Iteration-level scheduling

Orca's fix is to schedule one step at a time. The scheduler runs the model for a single iteration on the current set of requests. When the step returns, finished requests leave and waiting requests can join before the next step.

```mermaid
flowchart LR
  W[waiting queue] -->|admit if cache has room| R[running set]
  R --> S[run one iteration: one token each]
  S --> C{request done?}
  C -->|yes| F[return to caller, free its cache]
  C -->|no| R
  F --> W
```

### A worked trace

Request A needs 2 tokens, request B needs 6. Request C arrives during step 2 and needs 3.

| | Fixed batch | Per-iteration |
|---|---|---|
| A returns after | step 6 (waits for B) | step 2 |
| C starts at | step 7 | step 3 |
| C returns after | step 9 | step 5 |

Nothing got faster per step. Requests simply stopped waiting on unrelated work.

## Room in the cache is the real limit

A request can only join if there is GPU memory for its [[KV Cache]]. That cache grows with every token and is freed when the request ends. If each request reserves one large contiguous chunk, much of it is wasted by fragmentation, and identical prefixes get stored twice.

PagedAttention, the idea behind vLLM, borrows paging from operating systems. The cache is stored in small fixed-size blocks that do not need to be next to each other, and blocks can be shared when the tokens match. So the scheduler's question becomes: are there enough free blocks for this request's next step? A finished request returns its blocks so the next one can use them.

## Speeding up the serial chain

Even with good scheduling, a reply of $K$ tokens needs $K$ steps in a row through the large model.

Speculative decoding attacks that chain. A small, cheap model guesses several tokens ahead. The large model then checks all the guesses in one pass and keeps the ones its sampling rule accepts. That rule leaves the large model's output distribution unchanged, and it needs no retraining. On T5-XXL, the authors report a 2–3× speedup over the standard T5X implementation, with identical outputs.

The cost is the extra work of the small model plus wasted guesses. The win is fewer serial trips through the big weights.

## Which fix for which limit

| Symptom | Fix |
|---|---|
| Short requests stuck behind long ones | Iteration-level scheduling |
| Few live requests fit because cache memory is wasted | Paged cache with block sharing |
| Attention score traffic dominates step time | IO-aware kernel such as FlashAttention |
| Long replies, cheap model guesses well | Speculative decoding |

[[GPU Systems]] helps you tell these cases apart. [[prefix-reuse-and-chunked-prefill|Prefix Reuse and Chunked Prefill]] covers long prompts, and [[Production Serving]] covers what happens when the cache is full.

> [!important]
> Schedule per step, not per request, and admit a request only when its cache blocks fit.

## Sources
- [Orca, OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/yu)
- [PagedAttention](https://arxiv.org/abs/2309.06180)
- [FlashAttention](https://arxiv.org/abs/2205.14135)
- [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192)
