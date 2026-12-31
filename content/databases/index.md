---
title: Databases
tags: [databases, hub]
date: 2026-10-26
description: How databases keep transactions isolated, how to design tables, how SQL runs, and how storage engines lay data out.
---

A database stores data so many users can read and change it at once without corrupting it. These pages cover how transactions stay isolated, how to design tables, how SQL queries run, and how storage engines lay data out on disk. Most concurrency examples use MySQL's InnoDB engine.

```mermaid
flowchart TD
  Design[relational design] --> SQL[SQL and indexes]
  SQL --> Concurrency[transactions and isolation]
  SQL --> Storage[pages, trees and logs]
  Concurrency --> Storage
```

## Transactions and concurrency

Two transactions running at once can see each other's half-done work unless the database stops them. The isolation level decides what a read may see.

- [[Isolation Levels]]: what each level allows, and why reading from a replica is a separate problem.
- [[Multiversion Concurrency Control (MVCC)]]: how InnoDB keeps old row versions so reads don't block writes.
- [[Locking]]: record, gap and next-key locks, plus deadlocks.

A plain `SELECT` reads a snapshot and never blocks writers. If your decision must still hold when you write, such as "is there stock left?", use a locking read or a conditional `UPDATE ... WHERE stock >= 1` instead.

## Designing tables

Functional dependencies tell you which columns depend on which. Normal forms use them to split a table without losing information.

- [[Functional Dependencies]]
- [[Third Normal Form]]
- [[Boyce-Codd Normal Form]]

## SQL

How you write queries, and how the database runs them.

- [[SQL Basics]] and [[Database Types]] for the language and column types.
- [[Relational Algebra]] for the math behind queries.
- [[Database Indexes]] and [[Query Execution]] for how a query finds rows fast.
- [[Window Functions]] for running totals and rankings.
- [[SQL Triggers]], [[Stored Procedures]] and [[PLpgSQL]] for code that runs inside the database.

## Storage engines

A query costs as much as the pages it touches, and a crash recovery is only as good as the log it can replay.

- [[B+ Trees]] and [[LSM Trees]]: the two main ways to index data on disk.
- [[slotted-pages|Slotted Pages]]: a fixed-size page that holds variable-length rows.
- [[Buffer Pool]]: the in-memory cache of disk pages.
- [[ARIES Recovery]] and [[redo-undo-and-binary-log|Redo, Undo, and Binary Log]]: how logs bring a database back after a crash.
- [[ClickHouse]] and [[DuckDB on Object Storage]]: column stores built for analytics. For ClickHouse in depth: [[clickhouse-architecture|architecture]], [[clickhouse-storage-layer|storage layer]], [[clickhouse-query-processing|query processing]], and [[clickhouse-integration-and-performance|integration and performance]].

New here? Read [[Isolation Levels]], then [[Multiversion Concurrency Control (MVCC)]], then [[Locking]]. For a quick tour of the same ideas, from transactions through indexes and replicas, see [this thread by jahirsheikh8 on X](https://x.com/jahirsheikh8/status/2113555622524494081).

## Sources

- [Database mechanisms, from transactions to replicas](https://x.com/jahirsheikh8/status/2113555622524494081)
