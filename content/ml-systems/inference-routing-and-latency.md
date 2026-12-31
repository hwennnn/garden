---
title: Inference Routing, Parallel Generation, and Latency
description: Model routing and cascading, speculative and parallel generation, disaggregated prefill/decode, and how multi-turn agent loops compound TTFT and TPOT.
tags: [ml-systems, ai-infra, inference]
date: 2027-01-01
---

A single LLM request looks fast on a benchmark slide, yet a 20-turn coding agent feels sluggish. **Inference engineering** for agents optimizes end-to-end latency and cost across the whole trajectory—by routing easy turns to cheaper models, generating tokens in parallel where possible, separating prefill from decode, and protecting the [[kv-cache|KV cache]] from avoidable misses.

## Breaking down agent latency: TTFT vs TPOT

Two metrics determine how fast an agent feels (see [[production-serving|Production Serving]]):

- **TTFT (Time to First Token):** the wait while the server runs **prefill** over the entire prompt before emitting token 1. Prefill is compute-bound and scales with uncached input tokens.
- **TPOT (Time Per Output Token)** or **ITL (Inter-Token Latency):** the time between consecutive generated tokens during **decode**. Decode is memory-bandwidth-bound because every token streams the full model weights and KV cache from GPU HBM.

Total latency for one turn with `N` output tokens is `TTFT + (N - 1) * TPOT`. In an agent loop with 25 turns, **TTFT dominates** whenever the prompt prefix changes—for instance, if a compaction rewrite or dynamic tool list invalidates the prefix cache (see [[ai-infra/context-compaction-and-retrieval|Context Compaction and Retrieval]] and [[prefix-reuse-and-chunked-prefill|Prefix Reuse and Chunked Prefill]]). Shortening the prompt helps twice: it reduces prefill work and removes distractors that cause [[ai-infra/context-rot-and-attention-dilution|context rot]]. To send memory changes without rewriting the prefix, use [[ai-infra/context-receipts-and-stable-prefixes|context receipts]]. Measure tail latency with **p95 and p99**, never averages, because one slow prefill stall blocks the entire agent turn.

## Model routing and cascading

Sending every turn—boilerplate classification, JSON formatting, and hard architectural reasoning—to the largest frontier model wastes both money and latency. Two patterns split traffic:

```mermaid
flowchart LR
    Q[Agent turn] --> R{Router or cascade}
    R -->|easy / high confidence| S[Small fast model]
    R -->|hard / low confidence| L[Frontier model]
    S --> V{Verifier passes?}
    V -->|yes| Out[Return output]
    V -->|no: escalate| L --> Out
```

- **Upfront routing (RouteLLM):** a lightweight classifier or similarity router predicts query difficulty before calling a model and sends simple prompts directly to a smaller model ([RouteLLM](https://arxiv.org/abs/2406.18665)).
- **Cascading (speculative escalation):** try the cheap, low-latency model first, check the output with a fast deterministic check (schema validator, compiler, unit test, or confidence score), and escalate to the frontier model only on failure. Cascades add latency on the escalated fraction, so they pay off when the small model solves most turns cleanly.

## Parallel generation and speculative decoding

Autoregressive decoding generates one token per forward pass, leaving GPU tensor cores underutilized at small batch sizes. Three techniques break that serial bottleneck:

1. **Speculative decoding.** A tiny **draft model** (or lightweight extra heads like Medusa/EAGLE) proposes `k` candidate tokens quickly, and the large **target model** verifies all `k` tokens in a single parallel forward pass ([Speculative Decoding](https://arxiv.org/abs/2211.17192)). Rejection sampling guarantees the output distribution is **mathematically identical** to running the target model alone. Speedup depends directly on the **acceptance rate**—highest on predictable code, JSON, and boilerplate, lowest on creative prose.
2. **Parallel candidate generation (shared-prefix batching).** When running Best-of-N or parallel tool exploration over the same prompt, serve all `N` continuations in one batch sharing a single KV-cache prefix via PagedAttention ([vLLM PagedAttention](https://arxiv.org/abs/2309.06180)). Because decode is memory-bandwidth-bound on model weights, generating 4 continuations in parallel often costs only slightly more wall time than generating 1.
3. **Parallel tool calls.** Prompting and configuring models to emit independent read-only tool calls in a single turn eliminates full LLM round-trips.

## Disaggregated prefill and decode

Even with continuous batching (see [[inference-scheduling|Inference Scheduling]]), mixing a 32K-token prefill with ongoing decode requests on the same GPU causes **prefill-decode interference**: the heavy prefill stalls TPOT for every user currently streaming tokens.

**Disaggregated serving**—introduced by systems like **DistServe**—splits GPUs into separate prefill and decode pools ([DistServe](https://arxiv.org/abs/2401.09670)). Prefill nodes process prompts at high compute utilization and transfer the resulting KV cache over high-speed interconnect (NVLink/RDMA) to decode nodes tuned for low TPOT. This lets operators scale prefill capacity independently for long-context agents without blowing up decode tail latency.

> [!important]
> For multi-turn agents, the cheapest latency win is rarely a smaller model—it is keeping the prompt prefix append-only so KV-cache reuse eliminates repeated prefill across turns, then routing routine steps to faster models.

## Sources

- [Fast Inference from Transformers via Speculative Decoding](https://arxiv.org/abs/2211.17192)
- [DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving](https://arxiv.org/abs/2401.09670)
- [RouteLLM: Learning to Route LLMs with Preference Data](https://arxiv.org/abs/2406.18665)
- [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180)
