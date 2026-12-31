---
title: Tensor Parallelism
description: How Megatron-style tensor parallelism splits transformer matrix multiplications across devices, and why the collective becomes the new constraint.
tags: [ml-systems]
date: 2026-10-26
---

Tensor parallelism splits the matrix multiplies inside each Transformer layer across several GPUs, so a layer too big or too slow for one GPU can run on many. Each GPU holds a slice of every weight matrix and does a slice of the math.

Plain data parallelism copies the whole model onto every GPU. That helps throughput but not memory: every GPU must still fit the full model. Tensor parallelism cuts the model itself.

## How the MLP is split

A Transformer's MLP block is two matrix multiplies with a GeLU in between: $Y = \text{GeLU}(XA)$, then $Z = YB$. With $P$ GPUs, Megatron-LM splits them like this:

1. **First matrix $A$, by columns.** Each GPU gets $1/P$ of the columns and computes its own slice of $Y$. GeLU works on each value separately, so each GPU can apply it to its slice with no communication.
2. **Second matrix $B$, by rows.** Each GPU multiplies its slice of $Y$ by its rows of $B$ and gets a partial $Z$ of full size.
3. **All-reduce.** The GPUs sum their partial results so every GPU has the full $Z$.

```mermaid
flowchart LR
  X["input X, copied on all P GPUs"] --> A["X times column slice of A, then GeLU"]
  A --> B["times row slice of B: partial Z"]
  B --> R["all-reduce: sum partial Z"]
  R --> Z["full Z on every GPU"]
```

Why not split $A$ by rows? Then each GPU would hold part of a sum, and GeLU of a sum is not the sum of GeLUs. You would need to communicate before the GeLU, adding a sync point.

Attention is split the same way. The query, key and value projections are split by columns so each GPU runs its own attention heads, and the output projection is split by rows. So one Transformer layer needs only **two all-reduces in the forward pass** (one for attention, one for the MLP) and two in the backward pass.

A **collective** is an operation all GPUs in a group take part in together, such as an all-reduce, where everyone ends up with the sum of everyone's inputs.

## Worked example

Hidden size $H = 1024$, and the MLP's inner size is $4H = 4096$ (the original Transformer also used 4×: 2048 inside for a hidden size of 512). Split across $P = 4$ GPUs:

- $A$ is 1024 × 4096. Each GPU holds 1024 × 1024.
- $B$ is 4096 × 1024. Each GPU holds 1024 × 1024.
- Each GPU stores a quarter of the MLP weights: 2 million numbers instead of 8 million.
- For 2,048 tokens in 16-bit numbers, each all-reduce sums a 2,048 × 1024 tensor: $2048 \times 1024 \times 2 = 4$ MiB per GPU, twice per layer.

## When it pays off

The question is not "is tensor parallelism faster?" but "do the saved memory and compute beat the cost of the all-reduces on these links?" Megatron-LM used up to 8-way tensor parallelism, on servers with 300 GB/s NVSwitch links between GPUs inside a server and 100 GB/s InfiniBand between servers. The split works best on fast links like the former.

| Measure | Why |
|---|---|
| Math throughput per GPU | Shows whether slices stay busy |
| All-reduce time | The cost the split adds |
| Step time at 1, 2, 4, 8 GPUs | Shows how well it scales on your links |

The tensor-parallel degree is usually chosen together with pipeline and data parallelism, memory per GPU, sequence length and latency targets. See [[gpu-systems|GPU Systems]].

> [!important]
> Splitting a matrix multiply trades compute for communication. Measure the all-reduce on your real interconnect before raising the degree.

## Sources

- [Megatron-LM paper](https://arxiv.org/abs/1909.08053)
- [Megatron-LM repository](https://github.com/NVIDIA/Megatron-LM)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
