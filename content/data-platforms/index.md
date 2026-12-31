---
title: Data Platforms
tags: [data-platforms, hub]
date: 2026-10-26
description: How committed row changes, a governed table, and an append-only event log become data other systems can read.
---

Operational systems write rows and events. Analytical systems need those facts again, in order, without scraping the database that is serving users. The pages here follow one change from a transaction log, into a governed table, and into a store that can aggregate as the rows arrive.

```mermaid
flowchart LR
  Txn[transaction log] --> Changes[change events]
  Changes --> Delta[Delta table]
  Changes --> Topic[append-only topic]
  Topic --> Columns[columnar store]
```

## Capturing changes

A snapshot answers what the table holds now. It drops the updates that happened between snapshots, and it usually misses deletes. Change data capture reads the database log instead, so each committed insert, update, and delete can be delivered in order.

- [[Change Data Capture]]: log-based capture from the transaction log, rather than polling queries

Use it when a downstream system needs the sequence of row changes. A domain event that records why the business took an action is a different record. That event still has to be written on purpose. See [[Transactional Outbox]] for the case where the application writes the event in the same commit as the state change.

## Governing tables

Once files land in object storage, something has to name them, control who can read them, and define which files belong to the current table. A lakehouse splits the control of the platform from the compute that processes the data, catalogs the tables, and keeps a transaction log beside the data files.

- [[Lakehouse]]: control plane and compute plane, Unity Catalog, and the Delta transaction log

The catalog is the governance layer. The transaction log is the table's history. They answer different questions: who may read a table, and which version of the table a reader sees.

## Serving fresh aggregates

An event stream keeps facts in the order they were appended. A columnar store reads those facts by column when a query only needs a few fields. An aggregate can be computed when the row is inserted, or later when someone asks.

- [[Realtime Analytics]]: an append-only topic, columnar storage, and aggregation at insert time versus query time

Read [[Change Data Capture]] when the source is a database log. Read [[Lakehouse]] when the result must be a governed table with versions. Read [[Realtime Analytics]] when the result is a stream plus a fast aggregate. A pipeline can use all three: the log feeds a topic, the topic lands in a table, and a view keeps a running total so the dashboard does not scan every event.

## Sources

- [Debezium features](https://debezium.io/documentation/reference/stable/features.html)
- [Databricks architecture overview](https://docs.databricks.com/aws/en/getting-started/high-level-architecture)
- [Apache Kafka introduction](https://kafka.apache.org/41/getting-started/introduction/)
- [ClickHouse MergeTree engine family](https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family)
