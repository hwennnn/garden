---
title: Realtime Analytics
tags: [data-platforms]
date: 2026-10-26
description: An append-only event log feeds a columnar store, and aggregates are either maintained as rows arrive or computed when a query runs.
---

**Realtime analytics** means answering questions about events, like page views or orders, soon after they happen. A common setup has three parts: an append-only event log that keeps every event, a columnar store that scans them fast, and a choice of when to compute totals, as rows arrive or when a query runs.

```mermaid
flowchart LR
  P[Producers] --> K[Kafka topic]
  K --> CH[ClickHouse MergeTree table]
  CH -->|query time| Q[Ad hoc query scans columns]
  CH -->|insert time| MV[Materialized view]
  MV --> AGG[Small aggregate table]
```

## The event log

[Apache Kafka](https://kafka.apache.org/41/getting-started/introduction/) stores streams of events durably. An event records that something happened. It has a key, a value, a timestamp and optional headers. Producers write events and consumers read them, and neither waits for the other.

- Events live in **topics**. A topic isn't a queue that forgets a message once read: consumers can re-read it, and a retention setting decides when old events are dropped.
- Topics are split into **partitions** spread across brokers. Events with the same key always go to the same partition.
- Order is guaranteed **within a partition**, not across a whole topic.
- Each partition is replicated, so losing one broker doesn't lose data.
- Each consumer group commits an **offset**, its position in each partition. After a crash, a consumer resumes from its last committed offset instead of starting over.

## The columnar store

A log is a poor place to scan a few fields across a huge table. [ClickHouse MergeTree tables](https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family) are a common choice for that. They give you columnar storage, partitioning, a sparse primary index and data-skipping indexes.

Each column is stored on its own, so a query that only needs `timestamp` and `status` doesn't read the rest of the row. `ReplicatedMergeTree` adds replication and dedupes repeated inserts, so retrying an insert after a network error doesn't create duplicate rows.

The table holds only the events you chose to load. It doesn't replace the log's retention and replay.

## When to compute totals

Aggregation is the expensive part, and you can pay for it at one of two times.

**At query time**, the query scans the stored columns and computes the total. It always sees every row, but it pays for the scan on every refresh.

**At insert time**, an [incremental materialized view](https://clickhouse.com/docs/concepts/features/materialized-views/incremental-materialized-view) works like a trigger. It runs a query on each inserted block and writes the result to a target table, where later inserts get merged in. Reading becomes a lookup on a small table. The cost moves from reads to writes.

Kafka Streams can also aggregate, keeping windowed totals as it reads and writes topics. Either way, the raw log is what you replay from if an aggregate turns out wrong.

| Question | Approach |
|---|---|
| New or rarely asked | Scan the columnar table at query time |
| Known total that must stay fast | Maintain it at insert time with a materialized view |
| Events for one key must stay in order | Keep that key in one partition |
| A consumer crashed | Resume from its last committed offset |

## Sources

- [Apache Kafka introduction](https://kafka.apache.org/41/getting-started/introduction/)
- [Kafka design: consumer position](https://kafka.apache.org/documentation/#design_consumerposition)
- [ClickHouse MergeTree family](https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family)
- [ClickHouse incremental materialized views](https://clickhouse.com/docs/concepts/features/materialized-views/incremental-materialized-view)
