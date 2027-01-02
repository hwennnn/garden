---
title: GPU Systems
tags: [ml-systems]
date: 2026-10-26
description: Transformer kernels run as many GPU threads over device memory, and attention is often limited by how bytes move.
---

A GPU runs the matrix products and attention in a [[Transformers|Transformer]] by starting thousands of small threads at once. For model serving, the limit is often not how fast the GPU does math, but how fast it can move bytes from memory to where the math happens.

## Host and device

CUDA splits a machine into two sides:

- The **host** is the CPU and its memory.
- The **device** is the GPU and its memory.

A program always starts on the host. Host code copies data to device memory, launches code on the GPU, and waits for it to finish. The function that runs on the GPU is called a **kernel**.

```mermaid
flowchart LR
  H[Host: CPU + RAM] -->|copy inputs| D[Device memory]
  H -->|launch kernel| G[GPU threads]
  G <-->|read / write| D
  D -->|copy results| H
```

## Threads, blocks, warps

When you launch a kernel, you start a **grid** of **thread blocks**. Every block in a grid has the same size. Inside a block, threads are grouped into **warps** of 32.

A warp runs in SIMT style (single instruction, multiple threads). All 32 threads run the same code, and they may take different branches. When they do, the threads not on the current branch sit idle until the paths rejoin.

Worked example: you launch blocks of 100 threads. That needs $\lceil 100 / 32 \rceil = 4$ warps, which is 128 lanes. The last warp has 28 lanes doing nothing. That is why block sizes are usually a multiple of 32, such as 128 or 256.

## What is inside the chip

From the programmer's side, a GPU is a set of **streaming multiprocessors (SMs)**. Each SM has:

- a **register file** for each thread's local values,
- a **unified data cache** that is split between L1 cache and **shared memory** (the split can be set at runtime),
- a separate **constant cache** for values that do not change during a kernel, such as some kernel parameters.

A larger L2 cache is shared by all SMs. Sizes differ between GPU generations, so don't treat one chip's numbers as universal.

Warps matter for memory too. Memory coalescing and shared-memory bank conflicts are both about how the 32 threads of a warp touch memory together.

## Bytes, not math, are often the limit

Ask how many math operations a kernel does per byte it loads.

Take one decode step with 16-bit weights. Each weight is 2 bytes and is used for one multiply and one add, so 2 operations. That is 1 operation per byte loaded. If 32 requests decode together, the same weight load feeds 32 tokens, so it becomes 32 operations per byte. With a small number of tokens per step, the GPU mostly waits on memory, and adding more math units would not help.

[[prefill-and-decode|Prefill and Decode Performance]] works through these ratios for a 7B model on an H100.

Attention has the same problem at long lengths. Standard attention writes the full score matrix to the large, slower high-bandwidth memory (HBM) and reads it back. FlashAttention splits the work into tiles that stay in on-chip SRAM, so the full score matrix never goes to HBM. The answer is exact, and it needs fewer HBM accesses. See [[Attention]] for the math it computes.

What still has to live in HBM: the model weights and the growing [[KV Cache]].

## More than one GPU

Smaller number formats cut the bytes each step has to move; see [[quantization|Quantization]]. When a model does not fit on one GPU, it is split across several, through [[tensor-parallelism|Tensor Parallelism]] or by placing experts on different devices as in [[Mixture of Experts]]. Then the step also pays for data sent between GPUs, and that link can become the new limit.

> [!important]
> Before tuning a kernel, count bytes moved and math done per step. If the ratio is low, cut bytes (bigger batches, smaller formats, tiling) rather than adding compute.

## Sources
- [CUDA programming model](https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html)
- [FlashAttention](https://arxiv.org/abs/2205.14135)
