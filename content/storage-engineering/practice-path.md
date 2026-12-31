---
title: Storage Practice Path
description: Hands-on projects that build storage engineering skill in order, from a toy key-value store to failure drills on a real cluster.
tags: [storage-engineering]
date: 2026-10-26
---

This is an ordered list of hands-on storage projects. Each one is small enough to finish and ends with a number to measure or a failure to watch. Reading explains how storage works; building and breaking it is what makes it stick.

## 1. A toy LSM key-value store

Build `put`, `get`, `delete`, and `scan` with a write-ahead log, an in-memory memtable, and immutable sorted files (SSTables) on disk, then add compaction and a bloom filter per file ([[lsm-trees|LSM Trees]]).

- **Done when** killing the process at any moment loses no acknowledged write.
- **Measure** write amplification and read latency before and after compaction.
- Guided version: the mini-lsm course in Rust.

## 2. A Raft lab

Implement leader election, log replication, persistence, and snapshots, then build a key-value service on top ([[raft|Raft]]). MIT 6.5840 publishes the labs and a test harness that drops, delays, and reorders messages.

- **Done when** the tests pass hundreds of runs in a row; flaky passes mean a real bug.

## 3. A toy FUSE filesystem

With libfuse or a language binding, mount a filesystem whose files live in a single image file or in your key-value store from project 1 ([[fuse-userspace-filesystems|FUSE and Userspace Filesystems]]).

- **Done when** `cp`, `mv`, `ls -l`, and editing with an editor work.
- **Measure** throughput with and without kernel attribute caching.

## 4. fio fsync measurements

Use fio to compare devices and settings ([[page-cache-and-fsync|Page Cache, fsync, and Durability]], [[nvme-vs-hdd|NVMe vs HDD]]).

```bash
fio --name=wal --rw=write --bs=4k --size=256m \
    --ioengine=sync --fdatasync=1 --directory=/mnt/test
fio --name=rand --rw=randread --bs=4k --size=1g \
    --ioengine=io_uring --iodepth=32 --direct=1 --directory=/mnt/test
```

- **Record** sync write latency percentiles on an NVMe drive, an HDD, a cloud volume, and tmpfs, and explain each number.

## 5. A ClickHouse cluster homelab

Run a cluster with containers or small VMs: two shards with two replicas each, plus three ClickHouse Keeper nodes ([[column-stores-and-mergetree|Column Stores and MergeTree]]). Load a public dataset and run failure drills:

- Kill a replica during inserts, then watch it catch up.
- Stop a Keeper node, then a majority, and note what still works.
- Fill a disk, corrupt a part file, and practice restoring from backup.
- Insert many tiny batches and watch parts and merges ([[compression-in-columnar-storage|Compression in Columnar Storage]]).

Write each drill as a short runbook: action, expected behavior, what actually happened.

## 6. Contribute upstream

Pick an open-source storage project (ClickHouse, SeaweedFS, MooseFS, RocksDB, etcd, libfuse) and start with issues marked for newcomers (ClickHouse uses the "easy task" label). Reproducing a bug report helps even before you write a fix, and it teaches you the codebase, the tests and the review process ([[performance-tooling|Performance Tooling]]).

> [!important]
> Every project should end in a number you measured or a failure you caused and explained.

## Sources

- [mini-lsm: build an LSM in a week](https://skyzh.github.io/mini-lsm/)
- [MIT 6.5840 Distributed Systems labs](https://pdos.csail.mit.edu/6.824/)
- [libfuse examples](https://github.com/libfuse/libfuse/tree/master/example)
- [fio documentation](https://fio.readthedocs.io/en/latest/fio_doc.html)
- [ClickHouse Keeper](https://clickhouse.com/docs/guides/sre/keeper/clickhouse-keeper)
- [Replication and sharding examples](https://clickhouse.com/docs/architecture/cluster-deployment)
- [ClickHouse easy tasks](https://github.com/ClickHouse/ClickHouse/labels/easy%20task)
