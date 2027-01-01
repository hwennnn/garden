---
title: ML Systems
tags: [ml-systems]
date: 2026-10-26
description: Inference is a systems problem of weights, a growing cache, a scheduler, and the devices that run each iteration.
---

A language model writes text by running the same big numeric function over and over, one new token at a time. Serving it well is a systems problem: a correct model can still miss its latency target or run out of memory. Four pieces decide how it goes:

- **Weights**: a huge table of numbers that stays fixed while requests come and go.
- **KV cache**: per-request memory that grows with every new token and is freed when the request ends.
- **Scheduler**: picks which requests run in the next step.
- **Devices**: GPUs with their own memory, fed by a host CPU that copies data and launches work.

```mermaid
flowchart LR
  Text[requests] --> Scheduler[scheduler]
  Scheduler --> Device[GPU]
  Weights[weights] --> Device
  Cache[KV cache] --> Device
  Device --> Tokens[next tokens]
  Tokens --> Cache
```

A decoder-only model (like GPT-2) predicts each token from the ones before it, so a long answer is a chain of steps that can't run in parallel. After the first pass over the prompt, every new token is another trip through all the weights.

Learn the math before the runtime. The KV cache exists because attention is masked, and the scheduler works per step because each step makes one token. A speedup only helps if it hits the limit you measured: memory traffic, serial steps, or cache size.

## The computation

- [[Math Foundations]]: shapes, feed-forward layers, back-propagation, and why inference only reads the weights.
- [[Tokens and Embeddings]]: text to ids to vectors. This is where sequence length, the thing every later stage pays for, gets decided.
- [[Attention]]: the weighted read that mixes positions, with several heads and a causal mask.
- [[Transformers]]: attention wrapped in residual blocks, stacked into a decoder.

## Serving on one GPU

- [[KV Cache]]: stores earlier keys and values so each step can reuse them. It's often bigger than people expect and varies per request, which is why it gets paged.
- [[inference-flops|Counting Inference FLOPs]]: the matrix multiplications of one layer, and how many operations prefill, cache generation, and decode take.
- [[prefill-and-decode|Prefill and Decode Performance]]: compare operations per byte with the GPU's ridge point to see which resource limits a step.
- [[vllm|vLLM Architecture]]: how one serving engine splits requests among processes and manages cache blocks.
- [[GPU Systems]]: kernels, warps, device memory, and why attention spends so much time moving data between HBM and on-chip memory.
- [[Inference Scheduling]]: deciding the batch at every step, paging the cache, and speculative decoding.
- [[Production Serving]]: admit a request only when it fits, stream tokens as they finish, free memory when done.
- [[inference-routing-and-latency|Inference Routing, Parallel Generation, and Latency]]: routing requests, generating tokens in parallel, and breaking down latency.

## Serving across GPUs

- [[Mixture of Experts]]: replaces a dense layer with a gate that picks a few experts per token, so parameter count and per-token compute come apart. Routing adds communication when experts sit on different GPUs.
- [[tensor-parallelism|Tensor Parallelism]]: splits one layer's matrix multiplies across devices, at the cost of an all-reduce.

## Reuse and reading papers

[[prefix-reuse-and-chunked-prefill|Prefix Reuse and Chunked Prefill]] avoids recomputing shared prompt prefixes and keeps long prompts from stalling other requests. [[reading-systems-papers|Reading Systems Papers]] turns a paper's speedup into a claim you can test.

## Changing the model

Not every quality problem needs new weights, and not every speedup needs a new model. [[model-adaptation|Model Adaptation]] compares in-context examples, retrieval, fine-tuning, and distillation. [[quantization|Quantization]] shrinks the bytes per weight and explains how INT8 and weight-only methods differ.

For the full staged path connecting GPU serving to prompting, RAG, agents, evals, and a production stack, follow [[paths/ml-and-ai-infra|ML and AI Infra Roadmap]] and [[ai-infra/ai-engineering-reference-stack|AI Engineering Reference Stack]].

## Build it once

Classic systems courses had you build an OS in C, a database kernel, a compiler, and a CPU in Verilog. The ML-systems versions are a Transformer, an autograd tensor engine, a CUDA kernel, an inference engine, and an RL-trained agent, each built from scratch once.

## Sources
- [Deep Learning](https://www.deeplearningbook.org/)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [Language Models are Unsupervised Multitask Learners](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)
- [Orca, OSDI 2022](https://www.usenix.org/conference/osdi22/presentation/yu)
- [PagedAttention](https://arxiv.org/abs/2309.06180)
- [CUDA programming model](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)
- [Switch Transformers](https://jmlr.org/papers/v23/21-0998.html)
- [From-scratch projects](https://x.com/Zen_with_AI/status/2103382055077945414)
