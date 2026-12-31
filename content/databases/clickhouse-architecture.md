---
title: ClickHouse Architecture
description: How ClickHouse splits into storage, query processing, and integration layers, and how it shards and replicates tables.
tags: [databases, clickhouse]
date: 2026-11-03
---

ClickHouse is a column-oriented OLAP database built for fast queries over tables with trillions of rows and hundreds of columns. It started in 2009 as a filter and aggregation operator for web-scale log data and became open source in 2016.

It is a single, statically linked C++ binary with no dependencies. Native code lets it use SIMD and avoid garbage-collection pauses.

## Three layers

The engine has three main layers, plus an access layer for sessions and wire protocols.

```mermaid
flowchart TB
  client["Clients: native, HTTP, MySQL and PostgreSQL protocols"] --> access["Access layer"]
  access --> qp["Query processing: parse, optimize, vectorized execution"]
  qp --> storage["Storage: table engines"]
  qp --> integ["Integration: table functions, external engines, formats"]
  storage --> mt["MergeTree family"]
  storage --> special["Special engines: dictionaries, Memory, Distributed"]
  storage --> virt["Virtual engines: PostgreSQL, Kafka, S3, Iceberg"]
```

- [[clickhouse-storage-layer|Storage layer]]: table engines that own the format and location of data. The MergeTree family is the main on-disk format.
- [[clickhouse-query-processing|Query processing layer]]: queries in SQL, PRQL or KQL become plans run by a vectorized engine, with optional LLVM compilation.
- [[clickhouse-integration-and-performance|Integration layer]]: reads and writes external systems and 90+ file formats.

## Table engine categories

| Category | Examples | Use |
|---|---|---|
| MergeTree family | MergeTree, ReplacingMergeTree, AggregatingMergeTree | Main persistent storage |
| Special purpose | Dictionaries, in-memory tables, Distributed | Speed up or distribute queries |
| Virtual | PostgreSQL, MySQL, Kafka, Redis, S3, Iceberg | Exchange data with other systems |

A **dictionary** is an in-memory key-value table that caches the result of a query run on a schedule. It trades some staleness for fast lookups.

## Sharding and replication

Sharding splits a table into independent shards by a sharding expression, usually on different nodes. It handles data sets bigger than one node (a few dozen TB) and spreads load. You can query shards directly or through the `Distributed` engine, which gives a global view.

Each MergeTree engine has a `ReplicatedMergeTree` twin. Replication uses Keeper, a C++ drop-in for ZooKeeper based on Raft, to keep a set number of replicas per shard. See [[clickhouse-storage-layer#Replication through Keeper|replication]].

## Ways to run it

- **On-premise**: one server or a cluster with sharding and replication.
- **Cloud**: a managed, autoscaling service.
- **Standalone**: a command-line tool that runs SQL over files, like a SQL take on `cat` and `grep`.
- **In-process (chDB)**: embedded in a host process, like DuckDB, so data passes without copies.

> [!important]
> Everything else builds on MergeTree: sorted immutable parts, merged in the background. Start with [[ClickHouse]] and [[clickhouse-storage-layer|the storage layer]].

## Sources

- [ClickHouse - Lightning Fast Analytics for Everyone (VLDB 2024)](https://www.vldb.org/pvldb/vol17/p3731-schulze.pdf)
