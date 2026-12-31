---
title: Change Data Capture
tags: [data-platforms]
date: 2026-10-26
description: Log-based change data capture reads the database transaction log so every committed change, including deletes, can be delivered in order.
---

Change data capture is how a downstream system learns that a row was inserted, updated, or deleted. The useful version does not poll the table. It reads the database's own log of committed changes.

[Debezium](https://debezium.io/documentation/reference/stable/features.html) is a set of source connectors for Kafka Connect. Each connector reads changes through that database's own change-capture feature. Compared with polling or dual writes, log-based capture:

- sees every change, with a short delay
- avoids the CPU cost of running polling queries over and over
- needs no extra "last updated" column
- captures deletes
- can include the old row and metadata such as the transaction id, when the database and config allow it

**Polling** runs queries (often over JDBC) for rows inserted or updated since the last pass. **Log-based capture** reads the database's own log, such as the MySQL binlog or MongoDB's oplog, and gets changes in the order they were applied ([comparison with polling](https://debezium.io/blog/2018/07/19/advantages-of-log-based-change-data-capture/)).

```mermaid
flowchart LR
  W[writes] --> DB[database]
  DB --> Log[transaction log]
  Log --> R[log reader]
  R --> Out[downstream]
  DB -.->|polling queries| Out
```

Why the log wins:

- A poll can miss a row that was inserted and deleted between two queries.
- After downtime, a poll sees only each row's latest state.
- A log reader resumes from where it stopped and still emits every change made meanwhile, as long as the database kept that part of the log.

Polling also asks every writer to mark changed rows, usually with a timestamp column. The log already contains the change, so the table does not need that column for capture to work. A query cannot return a row that is gone. The log can record the delete, and for an update it can carry the old values beside the new ones.

A log is not an archive of the whole table. Databases discard transaction logs they no longer need for recovery or replication. If a connector starts after that history is gone, it cannot invent the older rows from the log. Debezium's answer is a snapshot of the current state, including an incremental snapshot that can be triggered while the connector is running, and then the log from a recorded position. The snapshot and the log have to be ordered against each other for the same primary key. Otherwise an older scanned row can overwrite a newer committed change.

Keep the captured events append-only, with the source table, primary key, operation, log position, and before and after images when you have them. Derive the current table by applying events in log order. A delete must remove or tombstone the key. If the same event arrives again after a restart, apply it once. Identity is the table, the key, and the log position.

The log is a record of row facts. It does not automatically explain why a user or a service made the change. When the consumer needs that intent, the application writes an explicit event in the same database transaction as the state change and lets capture publish it. That pattern is [[Transactional Outbox]]. Plain table capture and outbox events can run through the same connector, but keep them as separate streams with separate meanings.

If the reader falls behind and the database deletes a log segment the connector still needs, recovery is a new snapshot. Mask or omit sensitive columns at capture time. A faithful copy of every row includes every secret stored in one.

A concrete Postgres to ClickHouse pipeline is on [[postgres-to-clickhouse-cdc|Postgres to ClickHouse CDC]].

Change feeds can also keep caches fresh: see [[global-storage-and-caching|Global Storage and Caching]].

## Sources

- [Debezium features](https://debezium.io/documentation/reference/stable/features.html)
- [Advantages of log-based change data capture](https://debezium.io/blog/2018/07/19/advantages-of-log-based-change-data-capture/)
