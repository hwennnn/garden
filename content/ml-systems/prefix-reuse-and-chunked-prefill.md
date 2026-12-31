---
title: Prefix Reuse and Chunked Prefill
description: How RadixAttention reuses KV-cache prefixes across calls, and how chunked prefill keeps long prompts from stalling token generation.
tags: [ml-systems]
date: 2026-10-26
---

Prefill is the first pass over a prompt that fills the [[kv-cache|KV cache]] before any reply token comes out. Two serving tricks make it cheaper:

- **Prefix reuse** skips prefill for the part of a prompt the server has already processed.
- **Chunked prefill** splits a long prompt into pieces, so requests already generating text do not stall behind it.

## Prefix reuse with RadixAttention

Many calls start with the same text: a shared system prompt, few-shot examples, or earlier turns of a chat. A plain server treats each call on its own and computes that prefix again every time.

RadixAttention, from SGLang, keeps the KV cache of past calls in a radix tree. A radix tree is a prefix tree whose edges can each hold a whole run of tokens instead of a single token.

```mermaid
flowchart TD
  R((root)) -->|"system prompt"| S((node))
  S -->|"chat 1: Hello! / Hi!"| C1((leaf))
  S -->|"chat 2: new question"| C2((leaf))
```

When a new call arrives:

1. **Match:** find the longest path in the tree that equals the start of the prompt, and reuse its cached keys and values.
2. **Pin:** each node keeps a count of running requests that use it. A node in use cannot be evicted.
3. **Extend:** compute only the rest of the prompt and add it to the tree as a new node.
4. **Evict:** when memory runs low, remove the least recently used leaf whose count is zero. Shared parents stay until they become leaves themselves.

### Worked example

Ten requests share a 1,000-token system prompt, and each adds a 50-token question.

- Without reuse: $10 \times 1{,}050 = 10{,}500$ prefill tokens.
- With reuse: $1{,}000 + 10 \times 50 = 1{,}500$ prefill tokens, 7 times less work.

If prompts share nothing, there is nothing to reuse, and you only pay the small cost of the lookup. Cached keys and values are only valid for the same model weights that produced them.

## Chunked prefill

Prefill and decode behave differently:

- **Prefill** handles the whole prompt in one go. It is slow per step but keeps the GPU's math units busy.
- **Decode** makes one token per request per step. Each step is fast but uses little of the GPU.

If a big prefill runs in the same step as ongoing decodes, those decodes stall and the gap between their tokens jumps. Sarathi-Serve fixes this in two parts:

- **Chunked prefill:** split a prompt into nearly equal chunks.
- **Stall-free batching:** set a token budget per step from the latency target. Put all running decodes in first, then fill the leftover budget with a prefill chunk.

### Worked example

The token budget is 512 per step and 12 requests are decoding, one token each. That leaves $512 - 12 = 500$ tokens for prefill. A new 2,000-token prompt then takes 4 steps to prefill, and the 12 decodes keep producing a token on every one of those steps. (See [[inference-scheduling|Inference Scheduling]] for the step-by-step loop.)

## Measuring it

Sarathi-Serve measures **capacity**: the highest request rate (queries per second) the system can sustain while meeting a latency target, such as a P99 time between tokens. Raw throughput alone rewards long queues that users would not accept. See [[littles-law-and-slos|Little's Law and SLOs]].

> [!important]
> Both tricks have a price. Prefix reuse only helps when prompts really overlap, and chunk size only makes sense against a latency target.

## Sources

- [SGLang (RadixAttention)](https://arxiv.org/abs/2312.07104)
- [Sarathi-Serve](https://arxiv.org/abs/2403.02310)
