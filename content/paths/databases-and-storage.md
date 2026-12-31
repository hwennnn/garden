---
title: Databases and Storage Roadmap
description: "An ordered checklist for learning databases and storage, from SQL to engine internals and distributed stores."
tags: [roadmap, databases]
date: 2026-10-28
---

Databases and storage is about how data is modeled, stored on disk, kept correct under concurrency, and survives crashes. Start with SQL, then open up the engine.

## Fundamentals

The model and the language.

- [ ] [[databases/database-types|Database Types]]: which kind of store fits which job
- [ ] [[databases/sql-basics|SQL Basics]]: querying and joining tables
- [ ] [[databases/relational-algebra|Relational Algebra]]: the math SQL compiles to
- [ ] [[databases/functional-dependencies|Functional Dependencies]]: the basis for good schema design
- [ ] [[databases/third-normal-form|Third Normal Form]]: removing redundant data
- [ ] [[databases/boyce-codd-normal-form|Boyce-Codd Normal Form]]: a stricter normal form and its trade-off
- [ ] [[databases/window-functions|Window Functions]]: rankings and running totals in SQL
- [ ] [[databases/stored-procedures|Stored Procedures]]: logic that runs inside the database
- [ ] [[databases/plpgsql|PLpgSQL]]: Postgres's procedural language
- [ ] [[databases/sql-triggers|SQL Triggers]]: reacting to row changes
- [ ] [[os-networking/virtual-memory|Virtual Memory]]: how the OS hands memory to a database

## Core

How a database engine works inside.

- [ ] [[databases/slotted-pages|Slotted Pages]]: how rows sit on a disk page
- [ ] [[databases/buffer-pool|Buffer Pool]]: caching pages in memory
- [ ] [[databases/b-plus-trees|B+ Trees]]: the default index structure
- [ ] [[databases/lsm-trees|LSM Trees]]: write-optimized storage
- [ ] [[databases/database-indexes|Database Indexes]]: picking and using indexes
- [ ] [[databases/query-execution|Query Execution]]: how a plan runs
- [ ] [[databases/isolation-levels|Isolation Levels]]: anomalies each level allows
- [ ] [[databases/locking|Locking]]: two-phase locking and deadlocks
- [ ] [[databases/multiversion-concurrency-control-(MVCC)|MVCC]]: row versions instead of read locks
- [ ] [[databases/redo-undo-and-binary-log|Redo, Undo, and Binary Log]]: the logs behind durability and replication
- [ ] [[databases/aries-recovery|ARIES Recovery]]: how a crashed database comes back
- [ ] [[storage-engineering/page-cache-and-fsync|Page Cache, fsync, and Durability]]: when a write is really on disk

## Advanced

Analytics, scale-out, and the storage layer.

- [ ] [[storage-engineering/index|Storage Engineering]]: the full track on storage layout, devices, and durability
- [ ] [[databases/clickhouse|ClickHouse]]: a columnar engine for analytics
- [ ] [[databases/clickhouse-architecture|ClickHouse Architecture]]: the three layers, sharding and replication
- [ ] [[databases/clickhouse-storage-layer|ClickHouse Storage Layer]]: parts, pruning, merges, and Keeper
- [ ] [[databases/clickhouse-query-processing|ClickHouse Query Processing]]: lanes, SIMD, and JIT
- [ ] [[storage-engineering/column-stores-and-mergetree|Column Stores and MergeTree]]: how column stores lay out data
- [ ] [[storage-engineering/compression-in-columnar-storage|Compression in Columnar Storage]]: why columns compress well
- [ ] [[databases/duckdb-on-object-storage|DuckDB on Object Storage]]: querying files in a bucket
- [ ] [[data-platforms/change-data-capture|Change Data Capture]]: streaming changes out of a database
- [ ] [[data-platforms/lakehouse|Lakehouse]]: tables on object storage
- [ ] [[data-platforms/realtime-analytics|Realtime Analytics]]: fresh aggregates at query time
- [ ] [[distributed-systems/event-time-and-watermarks|Event Time and Watermarks]]: handling late data in streams
- [ ] [[distributed-systems/replication|Replication]]: copies and their lag
- [ ] [[distributed-systems/partitioning|Partitioning]]: splitting data across nodes
- [ ] [[distributed-systems/production-scaling-case-studies|Production Scaling Case Studies]]: how large services scaled reads, sharded, and migrated data
- [ ] [[distributed-systems/quorums-and-anti-entropy|Quorums and Anti-Entropy]]: consistency in leaderless stores
- [ ] [[distributed-systems/cap-and-linearizability|CAP and Linearizability]]: what consistency guarantees mean
- [ ] [[distributed-systems/mapreduce-and-gfs|MapReduce and GFS]]: the classic large-scale batch stack
- [ ] [[storage-engineering/distributed-file-systems|Distributed File Systems]]: files spread across machines
- [ ] [[storage-engineering/fuse-userspace-filesystems|FUSE and Userspace Filesystems]]: building a filesystem outside the kernel
- [ ] [[storage-engineering/data-corruption-debugging|Data Corruption Debugging]]: finding where bytes went wrong

