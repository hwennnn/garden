---
title: Log Storage at Scale
description: Why logs are hard to store and query as volume grows, and why a columnar store keeps the same shape from 1 to 10 TB a day.
tags: [infra, observability]
date: 2026-11-03
---

Log storage is the part of [[Observability]] that holds every recorded event so people can search and aggregate it later. It is easy on one box with `grep`, and hard with hundreds of services and many kinds of readers ([ClickHouse is winning the Observability Wars](https://matduggan.com/clickhouse-is-winning-the-observability-wars/)).

Two audiences pull in opposite directions. Developers want logs instantly, want arbitrary queries and won't commit to a schema. Support staff, data teams and on-call want stable dashboards and a search bar that just works.

## The shape of log data

- Append-only: lines are never updated, and deleted in bulk by retention.
- Roughly time-ordered, but never exactly.
- Read in bursts: ignored for days, then a billion lines scanned during an incident.
- Highly repetitive: the same service names, hosts, errors and JSON keys.
- Queried as a narrow time range across fields, or an aggregate over a wide range with a few filters. Rarely "one row by ID".

## Why columns win

A row store keeps all fields of a line together on disk. If a log has 40 fields and the query needs 3, you still read all 40. A columnar store such as [[ClickHouse]] keeps each column separately, so this query reads only three columns:

```sql
SELECT service, status_code, count()
FROM logs
WHERE timestamp > now() - INTERVAL 1 HOUR
GROUP BY service, status_code
```

When a query touches 3 or 4 of dozens of fields, that can mean scanning 40 GB instead of 800 GB. Values in one column look alike, so they compress well: 10–14x with ZSTD on real observability data, against 2–3x for Elasticsearch. See [[compression-in-columnar-storage|Compression in Columnar Storage]].

## How stacks change as volume grows

```mermaid
flowchart LR
  A[1 TB/day: every stack is fine] --> B[5 TB/day: add Kafka buffer, shard math, many services]
  B --> C[10 TB/day: several clusters, dedicated platform team]
  A -.columnar.-> D[same design, more shards]
```

| Stack | 1 TB/day | 5–10 TB/day |
|---|---|---|
| Search index (Elasticsearch) | Good full-text search; needs lifecycle policies | Kafka in front to avoid bulk-reject storms; ~200 shards a day; separate clusters per signal |
| Label-indexed (Loki/Mimir/Tempo) | Fine once developers pick good labels | 65 to 180+ pods, hash rings, compaction, shuffle sharding |
| Hosted SaaS | Nothing to run | A pipeline team just to cut the bill |
| Columnar (ClickHouse) | About as complex; schema and `ORDER BY` design up front | Same design with more shards; materialized views for rollups become required |

At 10 TB a day, the columnar setup costs roughly $18–28K a month. A hosted SaaS bill at that volume runs to six or seven figures a month.

## The trade-offs

The columnar route makes you pay early. You design schemas and sort keys at a scale where other tools are easier, there is no native PromQL, and rebalancing after adding shards is manual (teams pre-provision or weight distributed tables). The return is that the system still looks like itself after the data grows tenfold.

> [!important]
> At small scale, pick whatever your team knows. Choose by which stack will still have the same shape after 5x more data.

Related: [[realtime-analytics|Realtime Analytics]], [[agent-operated-cluster|Agent-Operated Cluster]].

## Sources

- [ClickHouse is winning the Observability Wars](https://matduggan.com/clickhouse-is-winning-the-observability-wars/)
