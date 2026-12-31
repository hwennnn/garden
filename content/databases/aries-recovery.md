---
title: ARIES Recovery
tags: [databases]
date: 2026-10-26
description: ARIES replays the log to the crash point and then undoes transactions that never committed.
---

ARIES is a crash recovery method for databases. After a crash, it replays the log to rebuild the exact state at the moment of the crash, then undoes every transaction that never committed.

IBM Research built it for DB2 in the early 1990s. The name stands for Algorithms for Recovery and Isolation Exploiting Semantics.

Why both redo and undo? ARIES lets a dirty page reach disk before its transaction commits (called *steal*), so it needs undo. It also lets a commit finish while the page is still only in the [[Buffer Pool]] (called *no-force*), so it needs redo. Isolation between running transactions is a separate job, handled by [[Locking]] and [[Multiversion Concurrency Control (MVCC)|MVCC]].

## Three rules

- **Write-ahead logging.** A change goes into the log on stable storage before the changed page is written.
- **Repeat history.** On restart, redo everything up to the crash, even work that will be undone later.
- **Log the undo.** Each undo step is logged too, so a crash during undo does not reverse the same change twice.

## LSNs and commit

Every log record gets a log sequence number (LSN). Each data page stores the LSN of its newest change, the *pageLSN*. The engine also tracks the highest LSN flushed to disk, the *flushedLSN*.

A page can only be written once the log is flushed at least up to its pageLSN. On commit, the engine flushes the log through the commit record, and only then tells the caller the transaction committed. A later end record is bookkeeping and does not need an immediate flush.

## Abort and compensation records

Each log record points to the previous record of the same transaction. Abort follows that chain backward and reverses each update. For every reversed update it writes a *compensation log record* (CLR). CLRs are never undone. They mark how far undo got, so a second crash does not repeat the same reversal.

## Fuzzy checkpoints

A checkpoint limits how much log a restart must read. ARIES uses a *fuzzy* checkpoint, which lets other transactions keep running:

1. Write a begin-checkpoint record.
2. Snapshot two tables: the **active transaction table** (every transaction with no end record, its status and latest LSN) and the **dirty page table** (each unflushed page and the LSN that first dirtied it, the *recLSN*).
3. Write an end-checkpoint record holding both tables.

A master record on disk points at the latest begin-checkpoint record.

## Restart in three phases

```mermaid
flowchart LR
  M[master record] --> A[Analysis: scan forward from checkpoint]
  A --> R[Redo: scan forward from smallest recLSN]
  R --> U[Undo: walk losers backward, write CLRs]
  U --> Ready[accept new work]
```

| Phase | Direction | Result |
| --- | --- | --- |
| Analysis | Forward from the last checkpoint | Which transactions were active and which pages were dirty at the crash |
| Redo | Forward from the smallest recLSN | Pages restored to the crash state, including uncommitted work |
| Undo | Backward through uncommitted transactions | Uncommitted work reversed, each step logged as a CLR |

Redo skips a record when the page is not in the dirty page table, when the record's LSN is older than the page's recLSN, or when the page on disk already has a pageLSN at least as new.

## How InnoDB does it

MySQL's InnoDB follows the same shape without the ARIES phase names. Its redo log is ordered by LSN and trimmed as the checkpoint moves forward. Checkpoints are fuzzy: modified pages flush to disk gradually. On restart, InnoDB finds the checkpoint label and applies redo before accepting connections. It skips redo if every dirty page was already flushed. It then rolls back uncommitted transactions in parallel with normal work.

Undo records also serve old row versions to consistent reads. Restoring to a point in time after a backup uses the binary log, not this redo scan. See [[redo-undo-and-binary-log|Redo, Undo, and Binary Log]].

> [!important]
> Redo brings every page to the crash point, then undo removes the losers. Logging undo with CLRs makes recovery safe to restart if it crashes again.

## Sources

- [CMU 15-445 lecture notes: Database Crash Recovery](https://15445.courses.cs.cmu.edu/fall2024/notes/21-recovery.pdf)
- [InnoDB redo log](https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html)
- [InnoDB undo logs](https://dev.mysql.com/doc/refman/8.4/en/innodb-undo-logs.html)
- [InnoDB crash recovery](https://dev.mysql.com/doc/refman/8.4/en/innodb-recovery.html)
- [InnoDB checkpoints](https://dev.mysql.com/doc/refman/8.4/en/innodb-checkpoints.html)
