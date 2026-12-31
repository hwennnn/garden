---
title: LSM Trees
tags: [databases]
date: 2026-10-26
description: An LSM tree takes writes in memory, flushes sorted immutable files, and merges them to keep reads short.
---

A log-structured merge tree (LSM tree) is a storage layout that never updates data on disk in place. It buffers writes in memory, flushes them as sorted files, and merges those files in the background.

Why bother? With fixed pages, changing one row still rewrites a whole page, and twenty scattered updates can mean twenty seeks. Object stores can't change part of a file in place at all. An LSM tree turns all writes into sequential appends.

```mermaid
flowchart LR
  Change[change] --> Mem[memtable]
  Mem -->|fills| File[immutable SSTable]
  File --> Compact[compaction keeps the latest operation]
  Read[read] --> Mem
  Mem -->|key missing| File
```

## Writes

Each change first goes to an in-memory table, the **memtable**. A record holds the key, the operation, and (for a put) the value. A delete is its own record, and the newest put or delete for a key wins.

When the memtable fills up, it's sorted by key and written out as an immutable sorted file, an **SSTable**. That write is sequential, which suits both disks and append-only object stores. [[B+ Trees]] make the opposite trade: any insert may split a page in the middle of the tree.

## Reads

A read checks the memtable first. If the key is missing there, the search continues through SSTables from newest to oldest. Inside one file a binary search is enough, because the file is sorted. Doing that for every file gets slow once many files pile up. An in-memory summary can store the minimum and maximum key of each file, and a filter such as a Bloom filter can prove that a key is absent. A filter hit is only a maybe. A filter miss skips the file.

## Compaction

Compaction is a sort-merge of those files. It keeps the latest operation for each key and drops the older ones, so a delete eventually covers the puts beneath it. That frees space and shortens the read path. It is also the expensive part. Each logical write can be rewritten more than once while files are merged. That extra rewriting is write amplification.

Two organizations show up often. Universal compaction keeps files in one pool and merges them when a size limit is hit or too many files overlap in key range. Leveled compaction treats the smallest files as level zero, which may overlap, and merges them into larger levels whose files have sorted, non-overlapping ranges. Either way, compaction is background work that trades disk bandwidth for faster reads.

| Pressure | What grows | What brings it back down |
| --- | --- | --- |
| Write amplification | Physical rewrites during compaction | Universal compaction, which merges less often but leaves more files to read |
| Read amplification | Files a point lookup may open | Bloom filters, min and max keys, compaction |
| Space amplification | Old versions sitting under a newer put or delete | Merging until only the latest operation remains |

## LSM tree vs write-ahead log

The log that protects against a crash is a different structure. A write-ahead log records changes so [[ARIES Recovery]] can redo them. An LSM tree is the indexed organization that serves the data. Both append. Only one of them is the table.

> [!important]
> Choose an LSM tree when writes dominate and the storage prefers sequential I/O. Budget disk bandwidth for compaction, and expect a point read to open more than one file. A [[B+ Trees|B+ tree]] makes the opposite trade.

## Sources

- [CMU 15-445 notes: storage models, fall 2025](https://15445.courses.cs.cmu.edu/fall2025/notes/05-storage2.pdf)
- [CMU 15-445 notes: storage models, fall 2024](https://15445.courses.cs.cmu.edu/fall2024/notes/04-storage2.pdf)
- [RocksDB wiki: universal compaction](https://github.com/facebook/rocksdb/wiki/Universal-Compaction)
