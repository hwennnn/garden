---
title: vLLM Architecture
description: How vLLM moves a request through its API server, scheduler, and GPU workers while managing a paged cache.
tags: [ml-systems]
date: 2027-01-01
---

vLLM is a serving engine that runs a language model for many users on the same GPUs. It decides which tokens to process at each step and where to store each request's [[kv-cache|KV cache]], the saved key and value vectors of earlier tokens.

The current V1 engine splits this work across several processes. A **process** is a separate running program, here one program per job.

```mermaid
flowchart LR
  C[client] -->|HTTP| A[API server process]
  A -->|ZMQ: tokens| E[engine core process]
  E --> S[scheduler and cache manager]
  S --> W[GPU worker processes]
  W -->|new tokens| E
  E -->|results| A
  A -->|streamed text| C
```

## The path of a request

You can use vLLM as a Python library, with the `LLM` class, or start a server with `vllm serve`. On a server:

1. The **API server process** receives the HTTP request and converts text into token numbers. It talks to the engine core through ZMQ, a library for sending messages between processes.
2. The **engine core process** runs the scheduler, manages the KV cache, and repeatedly sends work to the GPUs.
3. Each **GPU worker process** loads its part of the model and runs it. When a model is split across 2 GPUs with [[tensor-parallelism|tensor parallelism]], there are 2 workers.
4. Results go back to the engine core, which updates the requests, and then to the API server, which turns tokens into text and streams it.

A separate data-parallel setup runs several complete copies of the model. Each copy has its own engine core, and any API server can send work to any of them.

## One loop for prefill and decode

In V1, the scheduler has a token budget for each step, set by `max_num_batched_tokens`. Prefill is the first pass over a prompt, and decode generates one new token per step. V1 treats both the same way: each request records how many of its tokens are already computed, and the scheduler assigns tokens to close the gap.

Suppose the budget is 512 tokens. There are 20 requests decoding, needing 1 token each, and a new prompt of 1,000 tokens. The 20 decoding requests use 20 tokens, leaving 492. The new prompt could then get 492 tokens in the first step and continue in later steps. This is [[prefix-reuse-and-chunked-prefill|chunked prefill]], and it keeps a long prompt from holding up everyone else's replies.

With **asynchronous scheduling**, the CPU plans step 2 while the GPU is still running step 1. The CPU puts placeholders where step 1's output tokens will go, so the two processors overlap their work.

## Finding cache blocks

Each request keeps a **block table**, a list from its logical blocks to physical blocks in GPU memory. Suppose each block holds 4 tokens and a request has 10 tokens. Its block table might be `[7, 2, 9]`: tokens 1–4 live in block 7, tokens 5–8 in block 2, and tokens 9–10 in block 9. The attention kernel follows that list and reads the blocks in order. Block 9 has 2 empty slots, which are the only unused slots for this request. With a block size of 16, the default in the original paper, each request wastes fewer than 16 slots.

Smaller blocks waste fewer slots but need bigger block tables and more lookups. If two replies share a partly filled block and then add different tokens, the original system uses **copy-on-write**: the first reply that writes to the shared block gets its own copy, leaving the other reply's data unchanged.

### Cached prefixes

vLLM stores the cache in fixed-size blocks and gives each full block a **hash**, a short fingerprint computed from its contents. The hash covers the block's own tokens and the hash of the block before it. Chaining the hashes makes each fingerprint identify the whole prefix.

For example, with a toy block size of 2 tokens, compare the prompts `A B C D E F` and `A B X D E F`. Only the first block, `A B`, can be reused. The last two tokens are the same text, but they follow different earlier tokens, so their keys and values differ. vLLM reuses only full blocks from the start of the prompt.

A hash can also include a cache salt, an extra value that keeps different tenants' caches separate. Changing any early token, such as putting the current time at the top of a system prompt, prevents reuse of everything after it.

## When the cache is full

By default, vLLM admits requests first-come, first-served. If the cache runs out, it **preempts** the most recently admitted running request: it frees that request's blocks and puts the request back at the front of the waiting queue. With priority scheduling, it removes the lowest-priority request instead.

The original [PagedAttention paper](https://arxiv.org/abs/2309.06180) describes two recovery options: swap the cache to CPU memory, or recompute it. Current V1 frees the blocks and recomputes the request when it returns, though prefix caching may restore part of the work.

Too many requests at once therefore cause repeated work. Lower the number of concurrent requests, shorten contexts, or use a smaller cache format if this happens. [[production-serving|Production Serving]] lists the metrics to watch.

> [!important]
> A free slot in the token budget is not enough to run a request. Every running request also needs cache blocks as its reply grows.

## Sources

- [vLLM architecture overview](https://docs.vllm.ai/en/latest/design/arch_overview.html)
- [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180)
- [vLLM prefix caching design](https://docs.vllm.ai/en/latest/design/prefix_caching.html)
- [vLLM automatic prefix caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching.html)
