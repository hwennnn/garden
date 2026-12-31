---
title: Storage Engineering
description: How data is laid out, made durable, replicated, verified, and debugged, from a single page on disk to a distributed file system.
tags: [storage-engineering, hub]
date: 2026-10-26
---

Storage engineering is about keeping bytes correct and fast when processes crash, disks lie, and machines disappear. These pages go from the layout of one page to clusters of machines, then to the tools that prove a design right and find out why it went wrong.

```mermaid
flowchart TD
  A[On-disk layout] --> B[Durability and the OS]
  B --> C[Devices]
  C --> D[Replication and consensus]
  D --> E[Distributed file systems]
  A --> F[Analytical storage]
  E --> G[Verification and debugging]
  F --> G
  G --> H[Practice path]
```

## On-disk layout

How records are arranged decides what reads and writes cost. Pages and B+ trees favor in-place updates and point reads; LSM trees turn random writes into sequential ones and pay with compaction.

- [[slotted-pages|Slotted Pages]]: how a page stores variable-length records
- [[b-plus-trees|B+ Trees]]: the index structure behind most point lookups
- [[lsm-trees|LSM Trees]]: turning random writes into sequential ones, then compacting
- [[buffer-pool|Buffer Pool]]: the cache of pages in memory

## Durability and the OS

A successful write is not a durable write. Logging, recovery, and correct use of fsync are what let a system acknowledge data and keep it through a crash.

- [[page-cache-and-fsync|Page Cache, fsync, and Durability]]: when a write is actually on disk
- [[redo-undo-and-binary-log|Redo, Undo, and the Binary Log]]: how a crash is replayed
- [[aries-recovery|ARIES Recovery]]: the canonical analyze, redo, and undo protocol
- [[virtual-memory|Virtual Memory]]: how the OS maps files and anonymous pages
- [[fuse-userspace-filesystems|FUSE and Userspace Filesystems]]: implementing a filesystem outside the kernel
- [[write-ahead-logs-on-object-storage|Write-Ahead Logs on Object Storage]]: append immutable segments to a bucket, commit a manifest, replay on read

## Devices

Disks and flash break different assumptions: seeks dominate one, parallelism and garbage collection the other.

- [[nvme-vs-hdd|NVMe vs HDD]]: seeks versus parallelism and flash garbage collection

## Analytical storage

Column layouts, sorted immutable parts, and compression make scans over billions of rows cheap.

- [[column-stores-and-mergetree|Column Stores and MergeTree]]: sorted immutable parts for scans
- [[compression-in-columnar-storage|Compression in Columnar Storage]]: why columns compress well
- [[clickhouse|ClickHouse]]: an analytical database built on that design
- [[clickhouse-architecture|ClickHouse Architecture]]: how a query travels through the server
- [[clickhouse-storage-layer|ClickHouse Storage Layer]]: parts, granules, and merges
- [[duckdb-on-object-storage|DuckDB on Object Storage]]: running analytical queries over files in object storage

For ClickHouse table design and query correctness applied to trace data, see [[clickhouse-trace-schema|ClickHouse Schema for Traces]] and [[clickhouse-query-correctness|Correct Queries over MergeTree]] in the [[agent-infra-engineering/index|Agent Infra Engineering]] track.

## Replication and consensus

Copies survive machine loss only if the system agrees on which copy is current.

- [[replication|Replication]]: keeping copies in sync
- [[quorums-and-anti-entropy|Quorums and Anti-Entropy]]: how many copies must agree, and how they catch up
- [[raft|Raft]]: leader election and a replicated log
- [[replicated-state-machines|Replicated State Machines]]: apply the same commands on every replica
- [[coordination-services|Coordination Services]]: a small, consistent store for membership and config
- [[partitioning|Partitioning]]: splitting data across machines

## Distributed file systems

One namespace over many machines: a consistent metadata service, chunks spread wide, and re-replication when a disk dies.

- [[mapreduce-and-gfs|MapReduce and GFS]]: a single namespace, chunks, and compute jobs over files
- [[distributed-file-systems|Distributed File Systems]]: metadata, chunk placement, and re-replication

## Verification and debugging

Storage bugs are rare, silent, and expensive. Model checking and fault injection find them before users do; checksums, profilers, and sanitizers explain them after.

- [[verifying-designs|Verifying Designs with TLA+ and Fault Injection]]: model checking a design, then injecting faults into the running system
- [[data-corruption-debugging|Data Corruption Debugging]]: checksums and finding silent damage
- [[performance-tooling|Performance Tooling]]: profilers and sanitizers

## Practice

- [[practice-path|Storage Practice Path]]: projects from a toy LSM store to failure drills on a cluster.
