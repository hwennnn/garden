---
title: Multiversion Concurrency Control (MVCC)
tags: [databases]
date: 2026-10-26
description: How an InnoDB snapshot read follows undo to a row version its ReadView still allows.
aliases: [MVCC, ReadView]
---

Multiversion concurrency control (MVCC) keeps old versions of a row so a reader can see a consistent snapshot instead of waiting for a writer. The details below follow MySQL's InnoDB.

The payoff: plain reads never block writes, and writes never block plain reads.

## Where old versions live

InnoDB adds hidden fields to every row. `DB_TRX_ID` holds the ID of the last transaction that inserted or updated the row. `DB_ROLL_PTR` points to an undo log record that can rebuild the version before that change.

So each row has a chain: the current version, then older versions rebuilt from undo. The undo log does two jobs. It lets a transaction roll back, and it lets readers walk back to an older version. *Purge* deletes undo once no reader can still need it.

The redo log is a different thing. It is the write-ahead log for crash recovery, not the version chain. See [[redo-undo-and-binary-log|Redo, Undo, and Binary Log]].

## Which version a reader sees

A snapshot is represented by a *ReadView*. In InnoDB's source (`read0types.h`) it holds four things:

- `m_ids`: the read-write transactions that were active when the view was made.
- `m_up_limit_id`: the low-water mark. Every ID below it is visible.
- `m_low_limit_id`: the high-water mark. No ID at or above it is visible.
- `m_creator_trx_id`: the transaction that owns the view.

The two limit names look swapped, but that is how the source spells them. For a row version written by transaction `x`:

1. If `x` is the reader itself, or `x < m_up_limit_id`, the version is visible.
2. If `x >= m_low_limit_id`, it is not visible: that transaction started after the snapshot.
3. In between, it is visible only if `x` is not in `m_ids`, meaning it had already committed.
4. If not visible, follow `DB_ROLL_PTR` to the older version and check again.

```mermaid
flowchart TD
  Row[current row version, written by x] --> Check{visible to this ReadView?}
  Check -->|yes| Return[return this version]
  Check -->|no| Undo[follow DB_ROLL_PTR to older version]
  Undo --> Check
```

When the view is made depends on the [[Isolation Levels|isolation level]]. Under Read Committed, each consistent read takes a fresh snapshot. Under Repeatable Read (the default), every consistent read in the transaction uses the snapshot from the first one. Either way, a transaction sees its own earlier changes.

## Snapshot read vs current read

- **Snapshot read:** a plain `SELECT`. It reads from the ReadView and takes no row locks.
- **Current read:** `SELECT ... FOR UPDATE`, `FOR SHARE`, `UPDATE` and `DELETE`. It reads the latest committed version and takes locks ([[Locking]]).

That split explains a common surprise. Under Repeatable Read, you `SELECT` a row and see one value. Another transaction commits a change. Your `UPDATE` then acts on the newer value you never saw.

## Long transactions are expensive

Undo can only be purged once no ReadView needs it. One forgotten open transaction keeps every newer version alive. Undo history grows, reads walk longer chains, and any locks it holds stay held. Watch `information_schema.innodb_trx` for transactions with an old `trx_started`.

Keep network calls out of database transactions. A hung call keeps the locks and the ReadView open. If the database later rolls back, the call's side effect stays done. Write an [[Transactional Outbox|outbox]] row in the transaction and make the call after commit.

> [!important]
> MVCC keeps reads non-blocking, but the version chain is only as short as the oldest open snapshot. A transaction left open is a storage problem.

## Sources

- [InnoDB multi-versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html)
- [Consistent nonlocking reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html)
- [InnoDB undo logs](https://dev.mysql.com/doc/refman/8.4/en/innodb-undo-logs.html)
- [InnoDB ReadView source (read0types.h)](https://github.com/mysql/mysql-server/blob/8.4/storage/innobase/include/read0types.h)
