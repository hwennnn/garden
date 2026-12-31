---
title: Column Stores and MergeTree
description: How column-oriented storage lays out data, and how MergeTree-style engines write immutable sorted parts and merge them in the background.
tags: [storage-engineering]
date: 2026-10-26
---

A **column store** keeps each column in its own file, so a query reads only the columns it needs. A query that sums one column of a 50-column table skips the other 49. Values of one type also sit side by side, which compresses well ([[compression-in-columnar-storage|Compression in Columnar Storage]]).

## Parts: immutable sorted runs

MergeTree-style engines, the family behind ClickHouse tables, never update data in place. Each insert writes a new **part**: a directory of column files sorted by the table's sorting key.

- **Sorting key**: rows in a part are ordered by `ORDER BY`, so ranges on its prefix are contiguous.
- **Granules**: each column is split into granules (8192 rows by default), the smallest unit read.
- **Sparse primary index**: one index entry per granule, not per row. It is small enough to stay in memory and narrows a query to a few granule ranges.
- **Marks**: per-column files that map each granule to an offset in the compressed column file.
- **Partitions**: parts never cross a partition (often by month), so whole partitions can be dropped cheaply.

```sql
CREATE TABLE events (
  ts DateTime, user_id UInt64, kind LowCardinality(String), value Float64
) ENGINE = MergeTree
PARTITION BY toYYYYMM(ts)
ORDER BY (kind, user_id, ts);
```

## Background merges

Many small parts make reads slow, because a query has to open each one. So background threads merge parts of the same partition into larger sorted parts, much like compaction in an [[lsm-trees|LSM tree]]. Merges are where variant engines apply their logic: ReplacingMergeTree keeps the latest row per key, SummingMergeTree and AggregatingMergeTree pre-aggregate. Because those effects happen only at merge time, a query can still see duplicates until a merge runs, or must use `FINAL`. For how ClickHouse builds on this, see [[databases/clickhouse-storage-layer|ClickHouse Storage Layer]].

| Symptom | Cause |
|---|---|
| "Too many parts" errors | Inserts arrive faster than merges, usually many tiny inserts |
| Slow point lookups | Sparse index reads a whole granule per match |
| Duplicates in Replacing tables | Rows not yet merged |

Batch inserts rather than sending rows one at a time. Mutations (`ALTER ... UPDATE/DELETE`) rewrite the affected parts and are expensive.

## Replication

ReplicatedMergeTree replicates per table: replicas record new parts and merges in a coordination log (ClickHouse Keeper, a ZooKeeper-compatible service built on Raft) and fetch parts from each other ([[coordination-services|Coordination Services]], [[replication|Replication]]). See [[clickhouse|ClickHouse]] for querying.

> [!important]
> Pick the sorting key to match your most common filters, and order its columns from low to high cardinality. The key decides what the sparse index can skip and how well each column compresses.

## Sources

- [MergeTree table engine](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree)
- [A practical introduction to primary indexes](https://clickhouse.com/docs/guides/best-practices/sparse-primary-indexes)
- [Data replication](https://clickhouse.com/docs/engines/table-engines/mergetree-family/replication)
- [C-Store: a column-oriented DBMS (VLDB 2005)](https://www.vldb.org/archives/website/2005/program/paper/thu/p553-stonebraker.pdf)
- [ClickHouse Keeper](https://clickhouse.com/docs/guides/sre/keeper/clickhouse-keeper)
- [Mutations](https://clickhouse.com/docs/sql-reference/statements/alter#mutations)
