---
title: Reading Systems Papers
description: Turn an ML systems paper's main claim into one checkable sentence, normalize its numbers, and decide how far the result carries over.
tags: [ml-systems]
date: 2026-10-26
---

An ML systems paper claims that some mechanism uses a limited resource better: GPU memory, compute, bandwidth or time. Reading it well means rewriting that claim so it can be checked, then checking it.

## Write the claim as one sentence

Fill in this template for each contribution:

> Under workload **W**, mechanism **M** improves metric **Y** over baseline **B**, while keeping constraint **C**.

For example: under chat traffic with shared prefixes (W), caching the prefix (M) cuts time to first token (Y) compared with no caching (B), with identical outputs (C). If you can't fill a slot, the paper didn't say it. Note any assumption the paper needs but never varies, such as one GPU type.

## Read in three passes

| Pass | Look at | You come away with |
|---|---|---|
| 1. Argument | Abstract, baseline, limiting words ("up to", "for long prompts") | The claim sentence |
| 2. Mechanism | Shapes, units, data movement, state changes | What resource it saves and where |
| 3. Evidence | Fair baselines, variance, ablations | Whether you believe it |

Skim the evaluation early. It tells you which method details deserve a careful read. An **ablation** removes one part of the system to show that part matters.

## Normalize the numbers

Turn every result into a rate and a cost before comparing:

```python
candidate_rate, baseline_rate = 120, 100   # tokens/second
candidate_cost = 2 * 3 / 3600              # 2 GPUs at $3/hour, per second
baseline_cost = 1 * 3 / 3600
speedup = candidate_rate / baseline_rate   # 1.2
efficiency = (candidate_rate / candidate_cost) / (baseline_rate / baseline_cost)
print(speedup, round(efficiency, 2))      # 1.2 0.6
```

The candidate is 1.2× faster but only 0.6× as many tokens per dollar. Even that comparison only holds if quality, workload, precision and latency limits match.

## Turn the claim into a test

Each claim becomes an experiment with a control, a measurement and a pass/fail line. For a prefix cache: replay the same traces with the cache on and off at several overlap levels, and reject it if compute time drops less than an amount you set up front. [[tensor-parallelism|Tensor Parallelism]] and [[prefix-reuse-and-chunked-prefill|Prefix Reuse and Chunked Prefill]] work through real cases.

## Gotchas

### A speedup with no context
**Symptom:** you hear "3× faster" and repeat it.
**Cause:** the baseline, hardware, workload, precision and metric got dropped.
**Fix:** never quote a speedup without them.

### Active parameters are not resident parameters
**Symptom:** a memory estimate for a mixture-of-experts model is far too low.
**Cause:** each token uses only some experts, but all of them sit in memory. Mixtral uses 13B active parameters per token out of 47B total ([Mixtral](https://arxiv.org/abs/2401.04088)).
**Fix:** budget memory for all parameters. See [[mixture-of-experts|MoE]].

### The average hides the queue
**Symptom:** great throughput, unhappy users.
**Cause:** averages hide queueing delay.
**Fix:** report throughput with the arrival pattern, time to first token and per-token latency percentiles.

### An analogy is not the real thing
**Symptom:** you assume a model server behaves like an OS.
**Cause:** PagedAttention borrows paging from virtual memory to manage the KV cache ([vLLM](https://arxiv.org/abs/2309.06180)), but not disk swapping or other OS policies.
**Fix:** list what was borrowed and what was not.

> [!important]
> A result carries over only as far as its workload, hardware, baseline and constraints match yours.

## Sources

- [FlashAttention-2](https://arxiv.org/abs/2307.08691)
- [Efficient Memory Management for LLM Serving with PagedAttention (vLLM)](https://arxiv.org/abs/2309.06180)
- [Orca](https://www.usenix.org/conference/osdi22/presentation/yu)
- [Mixtral of Experts](https://arxiv.org/abs/2401.04088)
