---
title: DuckDB on Object Storage
tags: [databases]
date: 2026-10-26
description: A community extension stores a native DuckDB database in a bucket by replacing the disk, not the engine.
---

`duckdb_object_storage` is a DuckDB community extension that keeps a normal DuckDB database in an object store bucket such as S3. DuckDB is a database in a single file, and a file on one laptop can't be shared with a second machine. The extension fixes that by swapping out the disk, not the database.

Everything DuckDB does still works: indexes, constraints, the write-ahead log and checkpoints. There is no catalog service to run and no fork of DuckDB.

## Using it

You attach a database with a `duckdb_objfs://` path. After that, your SQL looks the same as on a laptop:

```sql
ATTACH 'duckdb_objfs://analytics.db' AS db;
CREATE TABLE customers (id BIGINT PRIMARY KEY, email VARCHAR UNIQUE NOT NULL);
```

Another process, even on another machine, can attach the same database read-only. Readers only ever see committed data, never a half-written file, but they can be a little behind the writer.

Only one process may write. If a second writer starts by mistake, the newer one takes over and the older one gets an I/O error, so the two copies never quietly split apart.

## How it works

```mermaid
flowchart TD
  D[DuckDB engine] -->|open, read, write, sync| F[filesystem for duckdb_objfs://]
  F --> R[Rust core]
  R --> S[SlateDB: LSM store]
  S --> B[(S3 bucket)]
```

The extension registers a filesystem for the `duckdb_objfs://` scheme, and DuckDB keeps opening, reading, writing and syncing files as usual. A Rust core maps those calls onto SlateDB, an embedded [[LSM Trees|LSM store]] that keeps its own log and tables in the bucket.

Objects in a bucket can't be edited in place, but DuckDB edits its files in place. So each DuckDB block is stored under its own object key. When DuckDB calls sync, the write is durable in the bucket before the call returns. SlateDB's compaction runs inside the writer process, so there is no extra service.

## Database vs table format

A table format such as Iceberg solves a different problem: it lets many engines share the same Parquet tables, and it needs a catalog. You only get the features the format defines.

Storing DuckDB's own format keeps everything DuckDB has, like views, sequences and enforced keys. A one-row update goes into the write-ahead log and gets folded in at the next checkpoint, with no new data file. You can still attach this database and an Iceberg catalog in one session and join across them.

## The costs

- **One writer** per database.
- **Every commit is a round trip** to the bucket, tens of milliseconds on S3. Batch small writes.
- **Readers can lag by about ten seconds.** Always consistent, not always current.
- **Spill files stay on local disk.**
- **No `.duckdb` file in the bucket.** It holds SlateDB objects that stock DuckDB can't open. Move data in and out with `COPY FROM DATABASE`.

## Sources

- [A real DuckDB database in S3](https://dentiny.github.io/posts/duckdb-on-object-storage/)
- [Post sharing the write-up on X](https://x.com/yihong0618/status/2109782044096270767)
