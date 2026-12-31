---
title: Virtual Memory
tags: [os-networking]
date: 2026-10-26
aliases: [page fault, TLB]
description: "Each process has an address space the MMU translates through a multi-level page table."
---

Virtual memory gives each process its own private address space, as if it had the machine's memory to itself. The hardware MMU (memory management unit) translates each virtual page to a physical frame of RAM using a page table. This is what keeps processes isolated, lets memory be handed out lazily, and lets many processes share one copy of a library.

Pages are usually 4 KiB. On x86-64 the page table normally has 4 levels, so a translation can take 4 memory lookups.

```mermaid
flowchart LR
  VA[virtual address] --> TLB{in TLB?}
  TLB -->|hit| PA[physical address]
  TLB -->|miss| Walk[walk page table]
  Walk -->|page in RAM| PA
  Walk -->|not mapped yet| Fault[page fault]
  Fault --> Kernel[kernel maps the page]
  Kernel --> PA
```

## The TLB and huge pages

The TLB (translation lookaside buffer) is a small cache of recent translations. A miss means walking the page table. Huge pages of 2 MiB or 1 GiB let each TLB entry cover far more memory, so programs with big working sets miss less often.

## Page faults

A page fault is the CPU asking the kernel for help with an address it can't translate yet.

- **Minor fault**: the data is already in RAM, the kernel just adds a mapping. First touch of new memory and copy-on-write after `fork` are minor faults.
- **Major fault**: the kernel has to read from disk or swap. This costs milliseconds.
- **Invalid access**: the address isn't valid at all. The process gets `SIGSEGV`.

Example: `malloc` 1 GiB, then write one byte. The 1 GiB is only reserved. The write causes one minor fault, and only that one page uses physical memory.

## Crossing into the kernel

User code can't change page tables. It enters the kernel through a syscall, an interrupt, or an exception (a page fault is an exception, not a syscall). A syscall costs roughly 100 ns to 1 µs. To avoid that cost you can batch work into fewer calls, use the vDSO (the kernel maps functions like `clock_gettime` into user space), or bypass the kernel entirely with a library such as DPDK for networking.

## How malloc gets memory

glibc's `malloc` keeps per-thread arenas and free lists (bins) and merges neighboring free chunks. Small requests come from the heap, grown with `brk`. Requests of 128 KiB or more (the default `M_MMAP_THRESHOLD`) get their own `mmap`, which can be returned to the OS on free. `tcmalloc` and `jemalloc` add per-thread caches and fixed size classes.

Two kinds of waste:

- **External fragmentation**: free memory split into holes too small to use.
- **Internal fragmentation**: space lost by rounding a request up inside a block.

## Cache sizes and latencies

Rough figures for a modern x86 core. Each level is bigger and slower than the one above it. L1 is tiny, about 32–48 KB per core.

| Level | Latency |
|---|---|
| L1 | about 1 ns |
| L2 | about 3–5 ns |
| L3 | about 10–20 ns |
| DRAM | about 60–100 ns |

Caches move data in 64-byte lines. Two threads writing to different variables on the same line still fight over it. That's false sharing ([[Locks and Atomics]]).

## Sources
- [mallopt(3)](https://man7.org/linux/man-pages/man3/mallopt.3.html)
- [vdso(7)](https://man7.org/linux/man-pages/man7/vdso.7.html)
- [HugeTLB pages](https://docs.kernel.org/admin-guide/mm/hugetlbpage.html)
