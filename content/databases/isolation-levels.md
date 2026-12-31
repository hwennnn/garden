---
title: Isolation Levels
tags: [databases]
date: 2026-10-26
description: Which concurrent changes an InnoDB transaction can observe, from dirty reads through phantoms, lost updates, and replica lag.
aliases: [isolation]
---

An isolation level is the set of concurrent changes one InnoDB transaction is allowed to observe. InnoDB's default is Repeatable Read.

The classic anomalies:

- **Dirty read**: you see another transaction's uncommitted write.
- **Non-repeatable read**: you read a row twice and it changed, because someone committed an update in between.
- **Phantom**: the same range query gains or loses rows, because someone committed an insert or delete.
- **Lost update**: two transactions read a balance, each writes its own result, and one write vanishes. Repeatable Read doesn't stop this if the app computes from a snapshot read.
- **Write skew**: two transactions read overlapping data, both check a rule, and write *different* rows. Locks on the written rows don't protect the row each one only read.

| Level | Dirty | Non-repeatable | Phantom | Lost update / write skew |
|---|---|---|---|---|
| Read Uncommitted | yes | yes | yes | yes |
| Read Committed | no | yes | yes | yes |
| Repeatable Read | no | no | no for snapshot reads | yes, unless you lock or update conditionally |
| Serializable | no | no | no | no. A plain `SELECT` takes a shared lock |

Repeatable Read only mostly prevents phantoms. Say transaction A snapshot-reads a range, then B inserts a row there and commits. If A now updates that new row, the row becomes visible to A.

## ReadView

Read Committed builds a new [[Multiversion Concurrency Control (MVCC)|ReadView]] for every statement, so it sees newly committed data. Repeatable Read builds one at the first snapshot read and reuses it. `START TRANSACTION WITH CONSISTENT SNAPSHOT` builds it at begin. `mysqldump --single-transaction` uses that.

Read Committed takes almost no gap locks, so it runs into fewer deadlocks. It needs row-based binary logging to replicate safely. Correctness then comes from `UPDATE ... WHERE avail >= ?` and unique keys, not from the isolation level alone ([[Locking]]).

A product's price starts at 20. Session A reads it twice, and session B changes it in between:

```text
A: SELECT price ...        -> 20
B: UPDATE price = 25; COMMIT
A: SELECT price ...        -> 25 under Read Committed (new ReadView)
                           -> 20 under Repeatable Read (same ReadView)
```

Write skew in the same setting: two doctors, both on call. Each Repeatable Read transaction sees both on call and then updates only its own row. No common row was locked by the snapshot reads. Both can go off call.

Don't mix up the two Cs. ACID's C means each transaction moves the data from one valid state to another, such as stock never below 0. CAP's C means linearizability across replicas.

## Replicas

With async replication, the primary can commit before a replica applies the change. So a user can pay and still see "unpaid" when the next read hits a replica.

A product page can live with a little lag. Stock, balance and payment decisions can't. Read those from the primary, read the primary for a short window after each write, or wait until the replica has the write (`WAIT_FOR_EXECUTED_GTID_SET`). Semi-sync means at least one replica has received the binlog, not that it has applied it. It limits loss on failover. It does not stop stale reads.

Repeatable Read makes a repeated snapshot read stable. It does not make a read-then-write in application code safe, and a long transaction's ReadView blocks purge.

## Sources

- [InnoDB transaction isolation levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)
- [consistent read](https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html)
