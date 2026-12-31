---
title: High-Throughput Crawl and Index Systems
description: Removing bottlenecks in crawlers and search indexers using async I/O, zero-copy parsing, cache-friendly memory layouts, and profile-first optimization in Rust and C++.
tags: [systems-performance, data-pipelines, search]
date: 2026-12-24
---

At 1,000+ pages per second and 100+ MB/s of raw HTML, naive crawlers and indexers spend most of their CPU on tiny heap allocations, copying strings, and switching OS threads rather than doing useful work. **Systems-level optimization** in Rust or C++ removes that waste—using **async I/O** (handling thousands of sockets on a few threads) and **zero-copy parsing** (reading slices straight out of the raw byte buffer instead of allocating new strings)—so one server can replace a whole cluster.

**Concrete example.** Parsing a 100 KB HTML page into a full tree of heap-allocated string objects can trigger 5,000 memory allocations per page (5 million allocations/sec at 1,000 pages/s). A streaming parser that borrows slices from one reusable buffer does the same job with near-zero allocations.

## Where time actually goes

In high-throughput crawl and index pipelines, four bottlenecks dominate:

1. **Per-connection threads**: spawning one OS thread per in-flight HTTP fetch wastes megabytes of stack memory and thrashes the scheduler at 10,000 concurrent sockets.
2. **Allocator churn**: building a DOM tree that allocates a heap string for every tag and attribute creates millions of short-lived allocations per second, triggering lock contention or GC pauses.
3. **Random memory access**: chasing pointers across scattered heap nodes causes L3 cache misses (~40–100 ns each) on every token or posting entry.
4. **Unbounded fanout and missing timeouts**: spawning tasks without a semaphore or forgetting per-request deadlines leaks memory and sockets under slow peers.

## Async I/O with bounded concurrency

Use an event-driven runtime (`tokio` on `epoll`/`kqueue`, or `io_uring` on Linux) so a handful of OS threads multiplex tens of thousands of sockets. Always bound in-flight work with a semaphore and attach strict timeouts to every network call:

```rust
use std::sync::Arc;
use tokio::sync::Semaphore;

async fn fetch_bounded(sem: Arc<Semaphore>, urls: Vec<String>) {
    for url in urls {
        let permit = sem.clone().acquire_owned().await.unwrap();
        tokio::spawn(async move {
            let _permit = permit; // released when task exits
            // run HTTP fetch with connect + read timeout here
            let _ = url;
        });
    }
}
```

Bounding concurrency at the semaphore prevents memory blowups when a frontier bursts, and dropping `_permit` on exit guarantees no leaked slots even on early error returns.

## Zero-copy parsing and memory layout

Instead of allocating a new `String` for every HTML token or WARC header, read a chunk into a reusable byte buffer and return **borrowed slices** (`&[u8]` in Rust, `std::string_view` in C++) pointing directly into that buffer.

For indexing and scoring hot loops:

- **Arena / bump allocation**: allocate all temporary parse nodes for one document inside a single bump arena, then reset the arena pointer in $O(1)$ after indexing the document.
- **Structure of Arrays (SoA)**: store document IDs and term frequencies in separate contiguous arrays rather than an array of structs. Contiguous integer arrays compress cleanly and let the CPU auto-vectorize (SIMD) delta decoding and BM25 scoring.
- **Memory-mapped immutable segments (`mmap`)**: engines like [Tantivy](https://github.com/quickwit-oss/tantivy) and [Apache Lucene](https://github.com/apache/lucene/blob/main/dev-docs/file-formats.md) write immutable index segments and map them into memory so the OS page cache handles hot blocks without double-buffering in user space.

## Profile before optimizing

Never guess which part of a pipeline is slow — guessing usually adds a cache that hides the real bug. Measure with a sampling profiler (`perf`, `flamegraph`, or `pprof`), find the top 3–5 functions by CPU share and allocation rate, fix the underlying data structure or I/O pattern, and re-measure on the same workload.

> [!important]
> Zero-copy parsing and bounded concurrency beat micro-optimizations. Cutting 100,000 heap allocations per second out of your HTML parser saves more CPU than hand-tuning a hash function.

Related: [[crawl-data-pipelines-and-near-dedup|Crawl Data Pipelines and Near-Duplicate Detection]], [[keyword-search-and-bm25|Keyword Search and BM25]], [[os-networking/virtual-memory|Virtual Memory]], [[os-networking/linux-tools|Linux Tools]].

## Sources

- [Tantivy: Rust Full-Text Search Engine Library](https://github.com/quickwit-oss/tantivy)
- [Apache Lucene File Formats](https://github.com/apache/lucene/blob/main/dev-docs/file-formats.md)
- [Profile-first performance optimization workflow](https://x.com/Voxyz_ai/status/2117342228767281487)
- [Concurrency pitfalls: timeouts and bounded fanout](https://x.com/0xlelouch_/status/2087542843212439846)
