---
title: Performance Tooling
description: Using perf, flame graphs, gdb, and sanitizers to find where storage code spends time and why it misbehaves.
tags: [storage-engineering]
date: 2026-10-26
---

When storage code is slow, it is usually one of three things: CPU burned in the wrong place, time spent waiting (on disk, locks or page faults), or a bug that looks like slowness. Start with a cheap whole-machine view, then narrow down ([[linux-tools|Linux Tools]]).

## First look

- `top` or `htop`: which processes use CPU.
- `iostat -x 1`: how busy each disk is and how long requests take.
- `vmstat 1`: run queue, swapping and I/O wait.
- `pidstat -d`: disk I/O per process.

## perf and flame graphs

`perf` samples where the program is, many times a second, using CPU counters. The overhead is low enough for production.

```bash
perf stat -e cycles,instructions,cache-misses ./kv_bench
perf record -F 99 -g -p $PID -- sleep 30
perf report
# flame graph
perf script | stackcollapse-perf.pl | flamegraph.pl > cpu.svg
```

A **flame graph** draws those samples. Width is time on CPU and height is stack depth. Wide blocks near the top are the functions to look at.

A normal profile only sees time on the CPU. An **off-CPU** flame graph (for example from the bcc `offcputime` tool) shows time spent blocked on disk or locks. Build with `-fno-omit-frame-pointer`, or use DWARF unwinding, so the stacks are readable.

## gdb

- **Stuck process:** attach and run `thread apply all bt` to see what every thread waits on.
- **Crash:** enable core files with `ulimit -c unlimited`, then open one with `gdb ./bin core`.
- **Memory changing under you:** a watchpoint (`watch *ptr`) stops the program when that memory changes.
- **Hard-to-reproduce bug:** `rr` records a run so you can step backwards to where bad data was written.

## Sanitizers

Sanitizers add checks at compile time. They are too slow for production, so run them in tests and fuzzing:

| Sanitizer | Finds | Overhead |
|---|---|---|
| ASan | Out-of-bounds, use-after-free | ~2x |
| TSan | Data races | 5–15x |
| UBSan | Undefined behavior | Low |
| MSan | Uninitialized reads | ~3x |

## Method

The USE method checks **utilization, saturation and errors** for every resource (CPU, memory, disk, network). When you benchmark, change one thing at a time, write down the exact command and setup, and report tail latency percentiles ([[nvme-vs-hdd|NVMe vs HDD]], [[data-corruption-debugging|Data Corruption Debugging]]).

> [!important]
> Profile before optimizing, and look at off-CPU time too: storage code often waits more than it computes.

## Sources

- [perf wiki](https://perfwiki.github.io/main/)
- [Flame graphs](https://www.brendangregg.com/flamegraphs.html)
- [The USE method](https://www.brendangregg.com/usemethod.html)
- [Debugging with GDB](https://sourceware.org/gdb/current/onlinedocs/gdb.html/)
- [rr debugger](https://rr-project.org/)
- [Clang sanitizers](https://clang.llvm.org/docs/index.html)
- [Off-CPU analysis](https://www.brendangregg.com/offcpuanalysis.html)
- [ThreadSanitizer](https://clang.llvm.org/docs/ThreadSanitizer.html)
