---
title: ClickHouse Query Processing
description: How ClickHouse runs queries in parallel across SIMD lanes, cores and shards, and the plan, index, hash table, join and JIT optimizations it uses.
tags: [databases, clickhouse]
date: 2026-11-03
---

ClickHouse runs a query as a graph of operators that pass **chunks** of rows, not single rows. This vectorized model, like MonetDB/X100, cuts per-row function call overhead. See [[Query Execution]] for the general shapes.

## Three levels of parallelism

```mermaid
flowchart TB
  q["Query"] --> shards["Shards: many nodes scan at once"]
  shards --> lanes["Lanes: worker threads per node"]
  lanes --> simd["SIMD: many values per instruction"]
```

### SIMD

Hot loops are built as several kernels, for example plain, auto-vectorized AVX2, and hand-written AVX-512. The server picks the fastest at runtime with `cpuid`. The minimum is SSE 4.2, so it runs on 15-year-old machines.

### Multi-core lanes

The plan unfolds into **lanes**, one per worker thread (default: number of cores), each over a separate range of the table. Lanes merge as late as possible.

```mermaid
flowchart LR
  s1["Scan range 1"] --> f1["Filter"]
  s2["Scan range 2"] --> f2["Filter"]
  f1 --> rp["Repartition"]
  f2 --> rp
  rp --> a1["Aggregate"]
  rp --> a2["Aggregate"]
  a1 --> gm["GroupStateMerge"]
  a2 --> gm
  gm --> sort["Distribute, sort, merge"]
```

- Exchange operators like **Repartition** rebalance chunks when filters leave lanes uneven.
- Each operator is a state machine: need-chunk, ready, done. Threads walk the plan and move operators along. There is no central scheduler, and threads can steal work.
- Unlike morsel-driven designs, the plan fixes the maximum number of threads, and each range is much bigger than a typical morsel of about 100,000 rows. The thread count can still shrink or grow mid-query.
- When memory passes a limit, operators switch to external aggregation, sort or join instead of failing.

### Multi-node

For a sharded table, the node that got the query pushes work out. Remote nodes may send raw columns, filtered rows, partial aggregates, or full results. The initiator merges partial states and sorts.

## Optimizations

**Query rewrites.** Constant folding, `sum(a*2)` to `2 * sum(a)`, common subexpression removal, and `x=c OR x=d` to `x IN (c,d)`. Logical plans get filter pushdown.

**Using the sort order.** If `ORDER BY` is a prefix of the primary key, data is read in disk order and sorting is dropped. If `GROUP BY` is a prefix, **sort aggregation** runs over sorted runs, using less memory than hashing.

**Primary key analysis.** Filters on a key prefix are checked over key ranges with three-valued logic (all true, all false, mixed); mixed ranges split and recurse. Functions carry monotonicity traits, and some compute preimages, so `toYear(k) = 2024` becomes `k >= 2024-01-01 && k < 2025-01-01`.

**Filter order.** With a highly selective filter present, filters run column by column, most selective first, and only chunks with a match go on. Adding this in August 2022 caused a clear jump in ClickHouse's monthly release benchmark.

**Hash tables.** Over 30 variants come from one template, chosen per operator by key type and size. Tricks include 256 sub-tables for huge key sets, string tables split by length, direct lookup for few keys, size prediction, and prefetch.

**Joins.** All SQL join types, including as-of, with hash (naive, grace), sort-merge and index joins. The parallel hash join splits the hash table into partitions by hash modulo, so build threads do not fight over one lock.

**JIT compilation.** LLVM fuses operators, for example `a * b + c + 1` into one. It also compiles multi-aggregate `GROUP BY` and multi-key sorts. It only kicks in after an expression repeats a set number of times, and compiled code is cached.

## Workload isolation

- Threads per query scale with free cores to avoid oversubscription.
- Memory is tracked per server, user and query, with overcommit.
- I/O scheduling limits bandwidth and in-flight requests per workload class.

> [!important]
> Pick a primary key that matches common filters, sorts and groupings. Reads, sorts and aggregation all get cheaper when they line up with it.

## Sources

- [ClickHouse - Lightning Fast Analytics for Everyone (VLDB 2024)](https://www.vldb.org/pvldb/vol17/p3731-schulze.pdf)
