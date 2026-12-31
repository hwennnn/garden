---
title: ClickHouse Schema for Traces
description: Designing ClickHouse tables for span data, covering partitions, ORDER BY keys, skip indexes, text search, and TTL for storage growth.
tags: [agent-infra-engineering, databases]
date: 2026-10-28
---

A good ClickHouse table for traces is one whose sort order matches the questions people ask, so most queries read a small slice of the data. ClickHouse stores each column separately and sorts every part by the `ORDER BY` key, then keeps a sparse index with one entry per granule (8192 rows by default). See [[column-stores-and-mergetree|Column Stores and MergeTree]] for how parts and merges work.

## A starting table

```sql
CREATE TABLE spans (
  project_id   UInt64,
  start_time   DateTime64(9),
  trace_id     String,
  span_id      String,
  parent_id    String,
  name         LowCardinality(String),
  status_code  LowCardinality(String),
  duration_ns  UInt64,
  attributes   Map(LowCardinality(String), String),
  INDEX idx_trace trace_id TYPE bloom_filter GRANULARITY 4
) ENGINE = MergeTree
PARTITION BY toDate(start_time)
ORDER BY (project_id, toStartOfHour(start_time), name, start_time)
TTL toDateTime(start_time) + INTERVAL 30 DAY;
```

## ORDER BY: the real index

The primary key is the prefix of `ORDER BY`. ClickHouse can skip granules only when a filter matches a leading part of it. Put the column every query filters on first (the tenant or project), then a coarse time bucket, then lower-cardinality columns. Lower-cardinality columns earlier also give better compression.

## Partitions are for data lifecycle

`PARTITION BY` splits data into separate parts by a key such as day. It makes dropping old data cheap, but it is not a query index. Too many partitions means too many parts, and inserts that touch many partitions at once slow merges down. A day or month is the usual grain.

## Skip indexes

Skip indexes store a small summary per block of granules so a query can skip blocks that can't match.

| Type | Stores | Good for |
|---|---|---|
| `minmax` | min and max | loosely sorted columns, ranges |
| `set(N)` | up to N distinct values | values clumped together, rare error codes |
| `bloom_filter` | probabilistic membership | equality on high-cardinality IDs, map keys |
| `text` | inverted index of tokens | full-text search on messages and outputs |

A skip index only helps if matching values sit in few blocks. If a value appears once in a block, the whole block is read. Test on real data before keeping one, and prefer changing `ORDER BY`, a projection, or a materialized view first.

## Full-text search

Model inputs and outputs are long strings that people search by word. The `text` index is a real inverted index, and ClickHouse recommends it over the older `tokenbf_v1` and `ngrambf_v1` bloom filters, which are now deprecated. It is generally available from ClickHouse 26.2, but exact phrase search on it is still experimental.

## Storage growth and TTL

Spans with full prompts grow fast. Control it with:

- `TTL` to delete rows, or move them to a cheaper disk, after N days.
- Codecs such as `ZSTD` on large string columns ([[compression-in-columnar-storage|Compression in Columnar Storage]]).
- Splitting large payloads into their own table so hot queries never read them.

> [!important]
> Pick `ORDER BY` from the top three queries. It can't be changed in place later without rewriting the table.

## Projects

- Load a million synthetic spans, then try three `ORDER BY` keys and compare `rows read` in `EXPLAIN indexes = 1`.
- Add a `set` index on `status_code`, materialize it, and measure an "errors only" query before and after.

## Sources

- [Choosing a primary key](https://clickhouse.com/docs/best-practices/choosing-a-primary-key)
- [Choosing a partitioning key](https://clickhouse.com/docs/best-practices/choosing-a-partitioning-key)
- [Data skipping indexes](https://clickhouse.com/docs/optimize/skipping-indexes)
- [Text index for full-text search](https://clickhouse.com/docs/engines/table-engines/mergetree-family/textindexes)
- [TTL for data management](https://clickhouse.com/docs/guides/developer/ttl)
- [OpenTelemetry exporter for ClickHouse](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/clickhouseexporter)
