---
title: Postgres to ClickHouse CDC
description: Streaming row changes from Postgres into ClickHouse with Debezium and Kafka, applying updates and deletes, and backfilling without gaps.
tags: [agent-infra-engineering, data-platforms]
date: 2026-10-28
---

Change data capture (CDC) streams every insert, update, and delete from one database into another as it happens. Here the source is Postgres, holding projects, datasets, and eval configs, and the target is ClickHouse, where those rows get joined with traces. For the general idea, see [[change-data-capture|Change Data Capture]].

```mermaid
flowchart LR
  PG[(Postgres WAL)] -->|logical decoding, pgoutput| DBZ[Debezium connector]
  DBZ --> K[Kafka topic per table]
  K --> KE[ClickHouse Kafka engine]
  KE -->|materialized view| RMT[(ReplacingMergeTree)]
```

## How it works

Postgres writes every change to its write-ahead log. With `wal_level = logical`, a replication slot lets a reader decode changes in commit order, and Debezium's Postgres connector uses the built-in `pgoutput` plugin. Each change becomes a Kafka message with the row before and after, the operation, and the log position (LSN).

In ClickHouse, a Kafka engine table reads the topic and a materialized view writes into a `ReplacingMergeTree` keyed by the primary key, with the LSN as the version and a delete flag for deletes. The latest version wins on merge, and queries use `FINAL` or `argMax` until then ([[clickhouse-query-correctness|Correct Queries over MergeTree]]).

## Backfills

A new connector first takes a snapshot of existing rows, then streams changes. For a table added later, or to repair data, Debezium supports **incremental snapshots**: you insert an `execute-snapshot` signal into a signaling table (or a Kafka signal topic), and it reads the table in chunks while streaming continues. Chunks and live changes are merged so a snapshot row never overwrites a newer change.

## Gotchas

### Disk fills on the database
**Symptom:** Postgres disk keeps growing.
**Cause:** a replication slot holds WAL until its reader confirms it; a stopped connector holds it forever.
**Fix:** alert on slot lag and drop abandoned slots.

### Schema changes break the sink
**Symptom:** inserts into ClickHouse fail after a migration.
**Cause:** the topic has a new column the target table lacks.
**Fix:** add columns in ClickHouse first, following [[expand-contract-migrations|expand and contract]].

> [!important]
> Use the source log position as the version column, so replays and backfills can't move a row backward.

## Projects

- Run Postgres, Kafka, Debezium, and ClickHouse in containers. Update a row 1,000 times and check ClickHouse ends with the last value.
- Trigger an incremental snapshot on a 10M-row table while a script keeps updating it, then diff both sides.

## Sources

- [Debezium PostgreSQL connector](https://debezium.io/documentation/reference/stable/connectors/postgresql.html)
- [Debezium signaling and incremental snapshots](https://debezium.io/documentation/reference/stable/configuration/signalling.html)
- [Postgres logical decoding](https://www.postgresql.org/docs/current/logicaldecoding.html)
- [ClickHouse Kafka table engine](https://clickhouse.com/docs/engines/table-engines/integrations/kafka)
- [ReplacingMergeTree for CDC](https://clickhouse.com/docs/guides/replacing-merge-tree)
