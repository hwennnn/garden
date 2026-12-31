---
title: Production Serving
tags: [ml-systems]
date: 2026-12-24
description: A serving path admits a request, runs decoder iterations, streams tokens, and releases the cache when the request ends.
---

**Production serving** is the software around a trained model that turns an HTTP request into a live stream of tokens for many users at once. Model weights stay frozen here—no training happens.

Picture typing a question into a chat app while 50 other users send prompts to the same GPU. You see a short pause before the first word appears, then words stream onto your screen one by one. That pause is **prefill** (reading your whole prompt), and the steady stream is **decode** (generating one new token per step). [[Inference Scheduling]] decides which users share each GPU step; this page follows one request end to end.

## The path of one request

```mermaid
flowchart LR
  A[HTTP request] --> B[tokenize text to ids]
  B --> C{free cache blocks?}
  C -->|no| D[wait or refuse]
  C -->|yes| E[prefill: fill KV cache for prompt]
  E --> F[decode: one token per step]
  F -->|stream each token| A
  F --> G{stop or disconnect?}
  G -->|no| F
  G -->|yes| H[free cache blocks]
```

A request splits across two processors. The **CPU (host)** holds the HTTP connection, tokenizes text, and decides which requests run next. The **GPU (device)** holds the model weights and the live **KV cache** (stored key and value vectors from earlier tokens so the model does not recompute them on every step; see [[KV Cache]]).

1. Text becomes integer token IDs ([[Tokens and Embeddings]]).
2. **Prefill** processes the entire prompt in parallel and fills the KV cache.
3. **Decode** appends one new token per pass of the model.
4. Each token streams back to the client immediately instead of waiting for the full reply.

## Three numbers to watch

- **Time to first token (TTFT):** total wait before the first word appears (tokenizing, queueing, and prefill).
- **Time between tokens (TBT / inter-token latency):** time for one decode step plus any GPU queue wait.
- **Throughput:** total output tokens finished per second across all users at a given latency target.

**Worked example:** Suppose TTFT is 300 ms and TBT is 20 ms. A 200-token reply takes $0.3 + 199 \times 0.02 = 4.28$ seconds. Halving TBT saves nearly 2 seconds; halving TTFT saves only 0.15 seconds.

A reply of $K$ tokens normally needs $K$ serial passes, unless **speculative decoding** (a small draft model guessing several tokens that the large model checks in one pass) accepts multiple tokens at once. Always report TTFT, TBT, and throughput together—a server can look fast on one while stalling on another.

At high concurrency, mixing long prefills with streaming decode stalls **TPOT** (time per output token). Systems like DistServe separate prefill and decode onto different GPU pools; see [[inference-routing-and-latency|Inference Routing, Parallel Generation, and Latency]] for disaggregated serving, speculative decoding, and model routing.

## Admission is a memory decision

Every live request grows its KV cache by one slot per token until it finishes. If memory fragments across requests of different lengths, the GPU runs out of space long before compute is full.

**PagedAttention** fixes this by splitting the KV cache into fixed-size blocks—just like virtual-memory pages in an operating system—so requests can share blocks whenever their prompt prefixes match. When free blocks cannot fit a new request, queue or refuse it instead of overcommitting memory. Free the blocks immediately when a client disconnects or finishes.

## Engines and load testing

Three open-source serving engines handle most self-hosted GPU inference:

| Engine | Core strength | Best fit |
|---|---|---|
| **vLLM** | PagedAttention, continuous batching (adding/removing requests at every token step), and split API / engine / worker processes ([vLLM architecture](https://docs.vllm.ai/en/latest/design/arch_overview.html)) | General-purpose open-weight serving with wide model support |
| **SGLang** | **RadixAttention** (a prefix tree that reuses cached KV blocks across requests with the same starting prompt; see [[prefix-reuse-and-chunked-prefill|Prefix Reuse]]) | Multi-turn agents and long shared system prompts |
| **TensorRT-LLM** | Compiled **FP8 / INT4** (low-precision 8-bit and 4-bit number format) kernels tuned for NVIDIA GPUs | Maximum throughput per GPU on fixed, high-volume models |

Export TTFT, TBT, queue depth, and KV-cache block usage to Prometheus and Grafana, then load-test past 1,000 concurrent requests using realistic prompt lengths before calling a setup tuned ([LLM inference serving roadmap](https://x.com/akshay_pachaar/status/2088351130703339984); [Inference Engineering](https://www.baseten.co/inference-engineering/)).

## What to log

Log the model version, tokenizer version, decode steps, and whether each request was admitted, queued, or refused. With those fields, a sudden latency spike points directly to its cause: a long prompt, a full KV cache, memory-bandwidth limits ([[GPU Systems]]), rejected speculative guesses, or cross-GPU routing in [[Mixture of Experts]].

> [!important]
> Track TTFT and TBT separately, and treat a full KV cache as a signal to queue or refuse requests—never to squeeze one more request into a full GPU.

## Sources
- [vLLM architecture overview](https://docs.vllm.ai/en/latest/design/arch_overview.html)
- [Inference Engineering (Baseten)](https://www.baseten.co/inference-engineering/)
- [LLM inference serving roadmap](https://x.com/akshay_pachaar/status/2088351130703339984)
- [AI infrastructure engineering topics](https://x.com/0x0SojalSec/status/2085426456629596224)
- [Learn Inference](https://learn-inference.com)
- [Inference Engineering course](http://inferenceengineering.tech)
- [CUDA programming model](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)
- [Orca, OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/yu)
- [PagedAttention](https://arxiv.org/abs/2309.06180)
- [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192)
- [Sarathi-Serve](https://arxiv.org/abs/2403.02310)
