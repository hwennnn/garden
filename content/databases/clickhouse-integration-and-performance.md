---
title: ClickHouse Integration and Performance
description: How ClickHouse pulls data from other systems and formats, its built-in performance tools, and what ClickBench and TPC-H show.
tags: [databases, clickhouse]
date: 2026-11-03
---

ClickHouse connects to other data stores itself, rather than relying on separate ETL tools to push data in. This **pull** model keeps the setup small and lets you join local and remote data in one query.

## Integration options

It ships 50+ table functions and engines for ODBC, MySQL, PostgreSQL, SQLite, Kafka, Hive, MongoDB, Redis, S3, GCP and Azure stores, and data lakes.

```mermaid
flowchart LR
  remote["Remote system"] --> tf["Table function: ad-hoc read or write"]
  remote --> te["Table engine: persistent local table"]
  remote --> de["Database engine: maps a whole schema"]
  remote --> dict["Dictionary: pulled on a schedule"]
```

- **Table functions** go in `FROM` for one-off reads, or `INSERT INTO TABLE FUNCTION` to write out.
- **Table engines** are either passive (forward each query) or active (pull or subscribe, for example over PostgreSQL logical replication, keeping a full copy). See [[data-platforms/change-data-capture|Change Data Capture]].
- **Database engines** map every table of a relational database, with limited DDL.
- **Dictionaries** pull from almost any source at fixed intervals.

It reads and writes 90+ formats, including CSV, JSON, Parquet, Avro, ORC, Arrow and Protobuf. For Parquet, the optimizer uses embedded statistics and filters on compressed data. Clients can also connect over MySQL or PostgreSQL wire protocols.

## Built-in performance tools

All are exposed through system tables:

- Server and per-query metrics, such as part counts, cache hits and index use.
- A sampling profiler whose stacks can go to flame graphs.
- OpenTelemetry spans for query steps.
- `EXPLAIN` for the AST, logical and physical plans.

## Benchmarks

**ClickBench** runs 43 queries on a 100-million-row table of page hits, the kind of filter-and-aggregate work on wide tables that ClickHouse was built for. Each query's relative time is

$$
\frac{t_q + 10\,\text{ms}}{t_{\text{baseline}} + 10\,\text{ms}}
$$

and the total is the geometric mean. On a 16-vCPU, 32 GB machine with light tuning, the research system Umbra had the best hot time, and ClickHouse beat the other production databases tested on both hot and cold runs.

**VersionsBench** combines ClickBench, MgBench, Star Schema Benchmark and NYC Taxi queries, and runs every monthly release. Across 77 versions from March 2018 to March 2024, it got 1.72x faster.

**TPC-H** (scale 100, 64 vCPUs) covers normalized tables, a newer use case. As of v24.6, 11 queries were left out: seven need correlated subqueries, and four need join reordering or join predicate pushdown. Of the other 11, ClickHouse was faster on 5 and Snowflake on 6.

> [!important]
> ClickHouse is strongest on denormalized wide tables. Joins on star schemas work, but join reordering and subquery decorrelation were still missing as of v24.6.

## Sources

- [ClickHouse - Lightning Fast Analytics for Everyone (VLDB 2024)](https://www.vldb.org/pvldb/vol17/p3731-schulze.pdf)
