---
title: ClickHouse
tags: [databases]
date: 2026-10-26
description: MergeTree sorts each part by its key and skips granules with a sparse primary index.
---

ClickHouse is a column-oriented database for analytics. Its main table engine, MergeTree, stores a table as many sorted, immutable parts and uses a small sparse index to skip data it does not need to read.

That is a different design from the one big [[B+ Trees|B+ tree]] of a row store. It suits large scans and aggregations rather than single-row updates.

## Parts and merges

Each insert writes a new part. Rows inside a part are sorted by the table's key. In the background, ClickHouse merges parts in the same partition into bigger ones.

```mermaid
flowchart LR
  i1["insert"] --> p1["part 1 (sorted)"]
  i2["insert"] --> p2["part 2 (sorted)"]
  i3["insert"] --> p3["part 3 (sorted)"]
  p1 --> m["background merge"]
  p2 --> m
  m --> big["part 1-2 (sorted)"]
```

- Parts from different partitions are never merged.
- A merge does not promise that rows with the same key end up in one part. Do not count on merges for deduplication.
- A wide part keeps each column in its own file. A compact part keeps all columns in one file, which helps small, frequent inserts.

## Sorting key, primary key, partition key

| Clause | What it does |
|---|---|
| `ORDER BY` | Sort order inside each part. Also the primary key if you do not declare one |
| `PRIMARY KEY` | Optional. A prefix of the sort key, when the index should be shorter than the sort |
| `PARTITION BY` | Optional. Splits data into separate groups of parts |

Partitioning does not replace sorting. Most tables need no partition key, and most others need nothing finer than a month (by day is common for observability data). Do not partition by client ID. Put the client ID first in `ORDER BY` instead.

## The sparse primary index

ClickHouse splits each column into granules of `index_granularity` rows, 8,192 by default. A granule is the smallest unit it reads or skips.

The primary index stores the key of only the first row of each granule. One entry per 8,192 rows is small enough to keep in memory. Each part has its own index.

A worked number:

$$
\frac{100{,}000{,}000 \text{ rows}}{8{,}192 \text{ rows per granule}} \approx 12{,}208 \text{ index entries}
$$

A query that filters on the key columns checks the index and reads only granules that might match, and only the columns it needs. `EXPLAIN indexes = 1` shows how many granules each index kept, for example `Granules: 3/3609`. See [[Database Indexes]] for the dense alternative.

## Join algorithms

The `join_algorithm` setting picks how a join runs. [[Query Execution]] covers the textbook shapes; this is which ones ClickHouse offers.

| Algorithm | How it works |
|---|---|
| `hash` | Loads the right side into a hash table in memory. Supports every join kind, including `OR` of keys |
| `parallel_hash` | Same, but builds several hash tables at once |
| `grace_hash` | Splits the right side into buckets on disk from the start. Meant mainly for diagnosis |
| `full_sorting_merge` | Sorts both sides, then merges them |
| `partial_merge` | Fully sorts only the right side, in blocks with a min-max index so left blocks skip right blocks |
| `direct` | Looks up each left key in the right side. Works on dictionaries, EmbeddedRocksDB and MergeTree |
| `auto` | Tries `hash` and switches if it hits the memory limit |

To let hash joins spill to disk, set `max_bytes_before_external_join` or `max_bytes_ratio_before_external_join`, not `grace_hash`. If the right table is already sorted by the join key in its `ORDER BY`, a sorting merge can read it in order instead of sorting again.

> [!important]
> Pick `ORDER BY` for your most common filters. It decides both the sort and the index, and it is the main knob for how much data a query skips.

For the full design, see [[clickhouse-architecture|ClickHouse Architecture]], [[clickhouse-storage-layer|ClickHouse Storage Layer]], [[clickhouse-query-processing|ClickHouse Query Processing]] and [[clickhouse-integration-and-performance|ClickHouse Integration and Performance]].

For applied examples, see [[clickhouse-trace-schema|ClickHouse Schema for Traces]] and [[clickhouse-query-correctness|Correct Queries over MergeTree]].

## Sources

- [ClickHouse - Lightning Fast Analytics for Everyone (VLDB 2024)](https://www.vldb.org/pvldb/vol17/p3731-schulze.pdf)
- [MergeTree table engine](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree)
- [Custom partitioning key](https://clickhouse.com/docs/engines/table-engines/mergetree-family/custom-partitioning-key)
- [Primary indexes](https://clickhouse.com/docs/concepts/core-concepts/primary-indexes)
- [JOIN clause](https://clickhouse.com/docs/sql-reference/statements/select/join)
- [join_algorithm setting](https://clickhouse.com/docs/reference/settings/session-settings/join)
- [EXPLAIN](https://clickhouse.com/docs/sql-reference/statements/explain)
