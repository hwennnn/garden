---
title: Prefill and Decode Performance
description: Prefill usually waits on arithmetic and decode usually waits on memory, and the balance shifts with batch size, context length, and cached prefixes.
tags: [ml-systems]
date: 2027-01-01
---

Prefill reads a whole prompt in one pass, while decode generates the reply one token at a time. Prefill is usually limited by how fast the GPU can do math. Decode is usually limited by how fast it can read memory.

Take one weight stored as a 16-bit number, which is 2 bytes. Each token that uses it does one multiply and one add, or 2 floating-point operations (FLOPs). With one token, the GPU does 2 FLOPs for 2 bytes loaded. With 512 tokens, it loads that weight once and does $512 \times 2 = 1{,}024$ FLOPs.

## Comparing the work with the GPU

**Arithmetic intensity** is FLOPs divided by bytes moved. A GPU has its own ratio, the **ridge point**: peak FLOPs per second divided by memory bandwidth (bytes per second). Below the ridge point, the work is **memory-bound**: the math units wait for data. Above it, the work is **compute-bound**: the math units are fully occupied.

An NVIDIA H100 SXM lists 1,979 trillion 16-bit FLOPs per second with sparsity, a special case where half of the weights are zeros in a fixed pattern. For a dense model, use half of that, 989.5 trillion. Its memory bandwidth is 3.35 trillion bytes per second.

$$
\text{ridge point} = \frac{989.5 \times 10^{12}}{3.35 \times 10^{12}} \approx 295 \text{ FLOPs per byte}
$$

Using 1,979 would give about 591, which is the wrong ridge point for a dense model. The 295 figure matches the [transformer inference chapter of How To Scale Your Model](https://jax-ml.github.io/scaling-book/inference/).

With 16-bit weights, $T$ tokens processed together give roughly $2T / 2 = T$ FLOPs per byte, if reading weights dominates the memory traffic.

## Worked example

Use Llama 2 7B. Its weights take 13.48 GB at 16 bits, and it stores 524,288 bytes per token in its [[kv-cache|KV cache]], the stored key and value vectors of earlier tokens. See [[inference-flops|Counting Inference FLOPs]] for the operation counts. Assume each pass reads every weight and every needed cached value from GPU memory once, and that the GPU reaches its peak rates. Ignore the small traffic of intermediate results. Here 1 GB is one billion bytes.

| Pass | FLOPs | Bytes moved | FLOPs per byte |
|---|---:|---:|---:|
| Prefill, 1,024 tokens | 13,538 billion | 14.0 GB | 966 |
| Decode, 1 request at 2,048 tokens | 14.29 billion | 14.55 GB | 0.98 |
| Decode, 32 requests at 512 tokens | 431 billion | 22.08 GB | 19.5 |
| Decode, 32 requests at 2,048 tokens | 457 billion | 47.85 GB | 9.5 |

The prefill reads 13.48 GB of weights and writes $1024 \times 524{,}288 \approx 0.54$ GB to the cache. Its math takes at least $13.54 \times 10^{12} / (989.5 \times 10^{12})$ seconds $\approx 13.7$ milliseconds. Moving those bytes takes about 4.2 milliseconds, so math is the limit.

For one decode request at 2,048 tokens, the cache is $2048 \times 524{,}288 \approx 1.07$ GB. Reading 14.55 GB at 3,350 GB per second takes at least 4.3 milliseconds. Doing 14.29 billion FLOPs would take only about 0.014 milliseconds. So memory is the limit, even though this step does far less math than prefill.

```mermaid
flowchart TD
  A[count FLOPs and bytes of a pass] --> B{"FLOPs per byte above 295?"}
  B -->|yes| C["compute-bound: FLOPs / peak FLOPs per second"]
  B -->|no| D["memory-bound: bytes / memory bandwidth"]
```

## How the workload shifts the balance

**Batch size.** A batch is the set of requests the GPU runs together. Going from 1 to 32 requests at 2,048 tokens raises the memory time from 4.3 to about 14.3 milliseconds. The step is about 3.3 times slower and produces 32 times as many tokens, because all requests share one read of the weights.

**Context length.** Each request usually has its own cache. At 32 requests and 2,048 tokens, the caches take 34.36 GB, more than twice the weights. Bigger batches therefore give smaller and smaller gains, and decode attention stays memory-bound. Long prefills remain compute-bound, but their attention work grows with the square of the length.

Memory capacity also caps the batch. An 80 GB H100 has $80 - 13.48 = 66.52$ GB left after loading these weights. At 1.07 GB per request of 2,048 tokens, that fits at most 61 such requests, and fewer after the runtime takes some memory. So 295 requests of this length cannot fit on that GPU.

**KV cache state.** If a later turn of a chat reuses the cache of the previous conversation, only the new tokens go through the weight multiplications. Their attention still reads the cached prefix. If the server has removed that cache to free memory, it must run the earlier tokens again to rebuild it.

**System prompt size.** Consider a 1,000-token system prompt followed by a 24-token question. The first request prefills all 1,024 tokens. With [[prefix-reuse-and-chunked-prefill|prefix reuse]], a later request prefills only 24 new tokens, which on its own is far below the ridge point, so the scheduler combines those tokens with others. The cached system prompt still takes $1000 \times 524{,}288 \approx 0.52$ GB. Sharing saves storage and repeated computation, but each new token still attends to the whole prefix.

## What to change

| Limit | What helps | Cost |
|---|---|---|
| Prefill math | Faster low-precision math, shorter prompts, prefix reuse | Possible accuracy loss, or cache memory |
| Reading weights during decode | Bigger batches, [[quantization|quantized]] weights | Larger cache footprint or possible accuracy loss |
| Reading or storing the KV cache | Fewer key-value heads, 8-bit cache, shorter context | Possible quality loss |
| Long prefill stalls other replies | Split prefill into chunks, or separate prefill and decode GPUs | Longer wait for that prompt, or cache transfers |

These estimates are best cases. Real runs also pay to start GPU work, and small or irregular batches use the GPU less fully. [[inference-scheduling|Inference Scheduling]] explains how a server assembles each step. [[inference-routing-and-latency|Inference Routing]] covers separate GPUs for prefill and decode.

> [!important]
> Bigger batches share the weight reads, but each request usually brings its own cache reads. Count both before expecting a batching speedup.

## Sources

- [NVIDIA H100 specifications](https://www.nvidia.com/en-us/data-center/h100/)
- [All About Transformer Inference](https://jax-ml.github.io/scaling-book/inference/)
- [Llama 2 7B configuration (mirror)](https://huggingface.co/NousResearch/Llama-2-7b-hf/blob/main/config.json)
- [FlashAttention](https://arxiv.org/abs/2205.14135)
- [vLLM automatic prefix caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching.html)
