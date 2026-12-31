---
title: Redo, Undo, and Binary Log
description: InnoDB keeps three logs for three jobs - crash roll-forward, rollback and old versions, and replication or point-in-time recovery.
tags: [databases]
date: 2026-10-26
---

MySQL with InnoDB writes three different logs, and each one has a different job. The easiest way to keep them apart is to ask which question each log answers.

| Question | Log | What it does |
|---|---|---|
| How do we get back to where we were after a crash? | Redo | Replays page changes that had not reached the data files |
| How do we roll back, or show a reader an older version? | Undo | Stores how to reverse each change |
| How do replicas copy changes, or how do we replay after restoring a backup? | Binary log | Records change events at the server level |

## Redo log

The redo log is InnoDB's write-ahead log. It records each change to table data so the change can be replayed after a crash.

With the default `innodb_flush_log_at_trx_commit=1`, a commit flushes the redo log to disk. The changed data page can stay dirty in the [[buffer-pool|buffer pool]] and be written later. If the server crashes first, the durable redo record can rebuild it.

## Undo log

An undo log record says how to reverse the latest change a transaction made to a row. It does two jobs:

- **Rollback.** Undo reverses the changes of a transaction that aborts.
- **Old versions.** A reader in a consistent snapshot gets the older row value from undo. This is how [[multiversion-concurrency-control-(MVCC)|MVCC]] works in InnoDB.

Old undo can only be thrown away (purged) once no open snapshot needs it. A long-running transaction keeps its snapshot open and blocks purge, so undo history keeps growing. Commit transactions regularly, including read-only ones.

## Binary log

The binary log is written by the MySQL server, not by InnoDB. It holds events that describe database changes. It has two uses:

- **Replication.** Replicas read the source's binary log and repeat the same changes.
- **Point-in-time recovery (PITR).** After restoring a backup, you replay the binary log events from after the backup to roll the data forward.

Crash recovery does not use the binary log. That is the redo log's job.

## What happens on restart

```mermaid
flowchart LR
  Crash[server crashes] --> Redo[apply redo from the last checkpoint]
  Redo --> Accept[accept connections]
  Accept --> Undo[roll back unfinished transactions with undo]
```

InnoDB applies redo during startup, before it accepts connections. It then rolls back transactions that were still running at the crash. A background thread does that rollback while new connections run, so until it finishes they may wait on locks the old transactions still hold. For the general algorithm behind this, see [[aries-recovery|ARIES Recovery]].

> [!important]
> Redo rolls forward after a crash, undo rolls back and serves old versions, and the binary log feeds replicas and point-in-time recovery.

## Sources

- [InnoDB redo log](https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html)
- [InnoDB undo logs](https://dev.mysql.com/doc/refman/8.4/en/innodb-undo-logs.html)
- [InnoDB multi-versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html)
- [The binary log](https://dev.mysql.com/doc/refman/8.4/en/binary-log.html)
- [InnoDB crash recovery](https://dev.mysql.com/doc/refman/8.4/en/innodb-recovery.html)
- [Point-in-time recovery using the binary log](https://dev.mysql.com/doc/refman/8.4/en/point-in-time-recovery-binlog.html)
