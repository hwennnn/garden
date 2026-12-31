---
title: ClickHouse Storage Layer
description: MergeTree parts, granules, pruning with primary keys, projections and skipping indexes, merge-time transforms, deletes, idempotent inserts, and replication.
tags: [databases, clickhouse, storage-engineering]
date: 2026-11-03
---

ClickHouse stores a MergeTree table as a set of immutable, sorted **parts** that background jobs merge into bigger ones. The idea comes from [[LSM Trees]], but with no levels: all parts are equal, so any parts can merge.

## Parts, granules and blocks

Each insert creates a part. A part is a directory with one file per column, and carries all the metadata needed to read it. Parts under 10 MB keep all columns in one file for better locality.

```mermaid
flowchart LR
  part["Part (directory)"] --> col["Column file"]
  col --> blk["Compressed block (~1 MB)"]
  blk --> gr["Granules of 8192 rows"]
  marks["Mark file: granule id to block offset"] -.-> blk
```

- A **granule** (8192 rows) is the smallest unit the scan and index operators handle.
- Disk I/O works on **blocks** of about 1 MB that hold several granules.
- Blocks use LZ4 by default. Codecs can chain, for example delta coding, then heavy compression, then AES. See [[compression-in-columnar-storage|Compression in Columnar Storage]].
- A per-column mapping stores each granule's block offset and offset inside the block, so random access still works.
- `LowCardinality(T)` swaps values for integer ids. `Nullable(T)` adds a NULL bitmap.

Merges use k-way merge sort, since parts are already sorted, and stop at a part size of 150 GB by default. Old parts are deleted once no query holds a reference.

### Sync vs async inserts

- **Synchronous**: each `INSERT` makes a part. Send rows in bulk, for example 20,000 at once.
- **Asynchronous**: the server buffers many small inserts to the same table and writes a part when the buffer fills or a timeout fires. This suits thousands of agents sending a few rows at a time.

## Pruning: reading less

ClickHouse has three ways to skip most rows.

| Technique | How it works | Cost |
|---|---|---|
| Primary key index | Sparse: first key of each granule. 1000 entries cover 8.1 million rows | Free once the sort order is set |
| Projections | Same rows stored sorted by another key; optimizer picks by I/O cost | More insert, merge and space cost |
| Skipping indexes | Small metadata per run of granules | Light |

Projections fill lazily from new parts unless you materialize them. Skipping index types:

- **Min-max**: good for loosely sorted data.
- **Set**: stores unique values; good when values clump together.
- **Bloom filter**: on rows, tokens or n-grams; helps text search, but not range or negative filters.

Partitions also store min and max of the partition expression, so whole partitions can be pruned.

## Merge-time transforms

Merges can change data as they run, without slowing inserts. The catch: a table may still hold unmerged rows. `SELECT ... FINAL` applies the transform at query time.

- **Replacing merges** keep the newest version of rows with the same key (by part time or a version column).
- **Aggregating merges** combine partial aggregate states, such as sum and count for `avg()`.
- **TTL merges** work on one part at a time: move it to cheaper storage, recompress, delete, or roll up.

```sql
CREATE TABLE tab (ts DateTime, msg String)
ENGINE MergeTree PRIMARY KEY ts
TTL (ts + INTERVAL 1 WEEK) TO VOLUME 's3'
```

This table moves parts whose rows are all older than a week to cheaper S3 storage.

**Materialized views** update incrementally: each new part in the source table runs the view's query, and the result lands in the view. Functions with `-State` store partial states; `-Merge` finishes them at read time.

## Updates and deletes

Neither method blocks inserts, and both are meant to be rare.

- **Mutations** rewrite all parts. They are not atomic, so a query may see mixed parts. Deletes this way rewrite every column.
- **Lightweight deletes** only set a bitmap column. Queries filter on it, and merges drop the rows later. Faster to run, slightly slower to read.

There are no tombstones, since parts have no time order.

## Idempotent inserts

After a timeout, a client cannot tell whether its insert landed. ClickHouse keeps hashes of the last N inserted parts (for example 100) and ignores a part whose hash it has seen. So the client can just resend the same rows. A client can also pass its own insert token. Replicated tables keep these hashes in Keeper.

## Replication through Keeper

A table's state is its set of parts plus metadata. Inserts, merges, mutations and DDL change it, and each change is logged in a replication log kept by about three Keeper processes using Raft.

```mermaid
sequenceDiagram
  participant N1 as Node 1
  participant K as Keeper log
  participant N2 as Node 2
  N1->>K: record insert (new part)
  N2->>K: read log entry
  N2->>N1: download part
  N2->>K: record merge after local merge
```

Other nodes replay the log in the background, so replicas are **eventually consistent**. Writes can wait for a quorum instead. New nodes copy a peer's state instead of replaying the log. Merges can be redone locally or fetched, trading CPU for network.

## Snapshots and durability

Each query reads a snapshot of parts taken at its start, with reference counts to keep them alive. That is snapshot isolation through versioned parts, a form of [[Multiversion Concurrency Control (MVCC)|MVCC]]. Statements are generally not ACID. ClickHouse writes parts straight to disk with no write-ahead log, and does not `fsync` new parts by default, so a power loss can lose recent data. See [[storage-engineering/page-cache-and-fsync|Page Cache, fsync, and Durability]].

> [!important]
> Merge-time features (replace, aggregate, TTL) are eventual. Until a merge runs, queries see the raw rows unless they use `FINAL`.

## Sources

- [ClickHouse - Lightning Fast Analytics for Everyone (VLDB 2024)](https://www.vldb.org/pvldb/vol17/p3731-schulze.pdf)
