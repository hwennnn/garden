---
title: Locking
tags: [databases]
date: 2026-10-26
description: How InnoDB locks index records, gaps, and next-key ranges, and how conditional updates avoid lost updates.
aliases: [locks, next-key lock]
---

InnoDB locks index records, not a row in the abstract. A predicate with no usable index can lock every scanned record and its gaps.

InnoDB's lock types:

- **Record lock**: one existing index record.
- **Gap lock**: the space between records, so inserts into that range wait. Gap locks don't conflict with each other, and they're a Repeatable Read thing.
- **Next-key lock**: a record plus the gap before it, written `(prev, cur]`. The default for current reads under Repeatable Read, to block phantoms.
- **Insert intention lock**: a gap lock taken by `INSERT`. Inserts at different spots in the same gap don't block each other.
- **Intention locks (IS/IX)**: table-level flags so a table lock can see that row locks exist.
- **MDL** (metadata lock): a long query plus an `ALTER` can block everyone queued behind them.

Shared locks (`FOR SHARE`) are compatible with each other. Exclusive locks (`FOR UPDATE` and writes) conflict with both. A snapshot read takes neither ([[Multiversion Concurrency Control (MVCC)|MVCC]]).

## How an equality lock shrinks

Under Repeatable Read, a unique-index equality hit degrades to a record lock. A miss gap-locks the gap where the key would sit. A non-unique equality takes next-key locks on the matches plus a gap lock after the last match. A range scan takes next-key locks over the range.

## Deadlock

A classic cycle: T1 locks A then wants B, T2 locks B then wants A. A second cycle: two transactions `SELECT ... FOR UPDATE` the same missing key. Both get a gap lock, because gap locks are compatible, then both `INSERT`. Each insert-intention lock waits on the other's gap lock. That shows up in check-then-insert idempotency. Prefer `INSERT` on a unique key.

The same cycle appears on two resource rows. InnoDB's wait-for graph (`innodb_deadlock_detect`) rolls back the smaller undo and returns 1213. `innodb_lock_wait_timeout` defaults to 50 seconds. A lock-wait timeout is not, by itself, a full deadlock rollback.

Avoid deadlocks by locking rows in one order (sort the sku ids), keeping transactions short, indexing the predicate, and retrying 1213. Read Committed drops gap locks and so avoids some of these cycles ([[Isolation Levels]]).

## Optimistic check

Pessimistic locking uses `SELECT ... FOR UPDATE` and holds the lock for the transaction. Optimistic locking uses `UPDATE ... SET v=v+1 WHERE id=? AND v=?`, and retries when zero rows change. Status CAS (`WHERE status='CREATED'`) fits a single-field transition and is naturally idempotent. Version CAS fits multi-field updates. Hot contention turns optimistic retries into a storm.

Here is a version check in action. Sessions A and B both read a counter: value 100, version 0. A writes 110 with `WHERE version=0` and bumps the version to 1. B's write, also guarded by `version=0`, now changes zero rows, so B re-reads and retries instead of silently overwriting A.

### Stopping oversell

To sell one item without overselling, let the database do the check:

```sql
UPDATE stock SET avail = avail - 1
WHERE sku = ? AND avail >= 1;
```

If the affected-row count is 0, the item is sold out. Never read, check and write in application code. On MySQL 8.0.16+, `CHECK (avail >= 0)` is a backstop. A very hot row still makes buyers wait in line. Common fixes are splitting stock into buckets, putting a queue in front, or pre-deducting in [[Redis]] with the database as the final guard.

The same rule covers money. Two refunds of 1,500 against a 2,000 payment must not both pass. Check `captured - refunded - reserved >= requested`, and don't release a reservation just because a call timed out.

### Two quick gotchas

- A duplicate insert on a unique key fails cleanly. A check-then-insert can deadlock on gap locks instead.
- `UPDATE ... WHERE unindexed_col=?` under Repeatable Read scans and locks every row, which acts like a table lock.

## Sources

- [InnoDB locking reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html)
- [deadlock example](https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlock-example.html)
