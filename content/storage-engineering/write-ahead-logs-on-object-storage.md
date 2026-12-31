---
title: Write-Ahead Logs on Object Storage
description: Keep the real copy of a Git repo or SQLite database in a bucket by appending immutable log segments, committing a small manifest, replaying on read, and compacting in the background.
tags: [storage-engineering, databases]
date: 2026-11-14
---

A write-ahead log on object storage turns a bucket into the durable home of a database or repository: writes append immutable objects, reads replay a snapshot plus the log tail, and a background job compacts. The local disk becomes a cache you can throw away.

Why bother? Objects in a bucket can't be edited in place, but they are cheap and durable. If every change is a new object and one small pointer says which objects count, many machines can serve the same data without sharing a disk.

## The shape: append, replay, compact

Every design here has the same three loops.

```mermaid
flowchart LR
  W[Write: upload immutable segment] --> M[Commit manifest or head with a conditional write]
  M --> R[Read: base snapshot + log tail]
  M --> C[Compact: merge small segments]
  C -->|logged as a change| M
```

- **Write.** Upload the new data as an immutable object, then append a sequenced log entry. Acknowledge the client only after the manifest commit succeeds.
- **Commit.** The manifest (or "head") is the one small object that says which segments are live. It moves forward with a compare-and-swap: re-check the old value, and retry if someone else won. Several waiting writes can share one commit (group commit).
- **Read.** Start from the latest checkpoint and replay the log after it to rebuild one committed view.
- **Compact.** Merge many small segments into fewer large ones. Compaction is itself a logged change, so readers pick up the new segment list.

This is the [[lsm-trees|LSM tree]] idea applied to a bucket instead of a disk.

## Example: Git on a log

A Git server can store each push this way.

1. Receive the push with `git receive-pack`, check ref rules and that all objects are present.
2. Fix thin packs and build a pack index, keyed by content.
3. Upload the pack as an immutable object and append a sequenced PUSH entry to the log.
4. Commit the manifest: re-check each ref's old value, using CAS with retry or group commit.

A read checks the manifest with a conditional GET, rebuilds the refs from a ref snapshot plus the log tail, then finds objects through the pack indexes using range reads and a bounded cache.

Maintenance has a single owner holding a [[leases-and-fencing|lease]]. It merges small packs geometrically, writes checkpoints that fold refs and the pack list so a cold start replays less, and audits that every object is still reachable.

## Example: SQLite, one changed page at a time

SQLite in WAL mode already writes changed pages to a log. A replicator reads committed WAL frames and encodes them as LTX files instead of shipping the whole database.

An LTX file holds a header with the transaction ID (TXID) range, the changed pages, a page index for random access, and a trailer with checksums. The header also carries a checksum of the database before the file applies, which ties each segment to the one before it. LTX files can be compressed, encrypted and compacted.

```mermaid
flowchart LR
  A[SQLite WAL frames] --> B[LTX segment: TXID range + pages + checksums]
  B --> C[Upload immutable object]
  C --> D[Verify bytes, then advance head conditionally]
```

Queries don't need a full restore. A paged VFS (SQLite's file layer) turns page faults into fetches: a page map picks the newest version of each page and range-reads only those bytes, caching what it verified. To recover, pick a TXID cut, find the LTX chain that covers it, check continuity and CRCs, and rebuild or fetch pages lazily. A level compactor merges page versions without changing the logical database.

## Log on a bucket vs plain file on a disk

| | Local file | Log on object storage |
|---|---|---|
| Source of truth | The disk | The bucket |
| Update | In place | New immutable object + manifest CAS |
| Commit cost | fsync | Round trip to the bucket |
| Many readers | Hard | Any machine can replay |
| Background work | Little | Compaction and checkpoints |

> [!important]
> Only the manifest commit makes a write real. Upload first, then flip the pointer with a conditional write, and never acknowledge before that flip succeeds.

Designs like these have few correct shapes, which makes them good targets for [[verifying-designs|TLA+ models]] before code. For a related approach that keeps DuckDB's own files in a bucket, see [[duckdb-on-object-storage|DuckDB on Object Storage]].

## Sources

- [Thread with the Git and SQLite diagrams](https://x.com/harjotsgill/status/2121327001218990559)
- [SQLite page replication diagram](https://x.com/harjotsgill/status/2121327007174697370)
- [LTX file format](https://github.com/superfly/ltx)
