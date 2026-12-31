---
title: Ledger and Reservations
tags: [distributed-systems]
date: 2026-10-26
aliases: [ledger]
description: "A ledger records every money movement as an entry, and a reservation sets money aside in the same transaction that checks the balance."
---

A **ledger** is an append-only record of every money movement. A **reservation** (or hold) sets money aside for a pending purchase so nobody else can spend it. Together they answer two questions: "how much can this account spend right now?" and "why is the balance what it is?"

Think of a hotel putting a hold on your card at check-in: the money is still yours, but you can't spend it elsewhere until the hotel charges or releases it.

## Journal vs balance

The **journal** is the history: each transaction has balanced entries, so money only moves and never appears from nowhere. The **balance row** is a fast summary built from that history. You read the balance to make decisions, and you can always rebuild it from the journal to check it.

Here each account has two numbers: `available` (free to spend) and `reserved` (held for pending purchases). This page keeps to one currency and never lets `available` go below zero.

## Reserve in one step

Two checkouts each want 80 from an account with 100 available. If both read the balance, both see 100, and both write, you have handed out 160. The check and the update must be one statement:

```sql
UPDATE accounts
SET available = available - 80, reserved = reserved + 80
WHERE id = 'a1' AND available >= 80
RETURNING available, reserved;
```

The first call returns `(20, 80)`. The second matches no row, so it returns nothing and no hold exists. In the same transaction, insert the reservation row and its journal entries only if the update returned a row. If any insert fails, the whole transaction rolls back, debit included.

In PostgreSQL's default Read Committed level, an `UPDATE` that waits on another transaction's change to the same row re-checks its `WHERE` clause against the new row. That is why the `available >= 80` guard still holds under concurrency. Rules that span several rows need ordered locks, one owner per account, or serializable transactions with a retry on serialization failure.

## A worked lifecycle

```mermaid
stateDiagram-v2
  [*] --> Reserved: reserve
  Reserved --> Reserved: capture part
  Reserved --> Released: release the rest
  Released --> [*]
```

| Step | available | reserved | Balance |
|---|---|---|---|
| Start | 100 | 0 | 100 |
| Reserve 80 | 20 | 80 | 100 |
| Capture 30 | 20 | 50 | 70 |
| Release the rest | 70 | 0 | 70 |

Capturing spends held money, so `available` doesn't change. Releasing returns what is left once the purchase is definitely done.

## Retries and corrections

- **Retries:** give each request a unique id and store its outcome in the same transaction. A timeout is not a reason to make a new id, because a new id can reserve twice ([[Idempotency]]).
- **Duplicates:** applying the same capture twice must not spend money twice. Record processed event ids and skip repeats.
- **Mistakes:** fix them with a reversing entry, never by editing old rows. The history stays explainable.
- **Reconciliation:** at a cutoff, compare your records with the bank or payment provider. Log what matched and what didn't, and resolve each difference. Never overwrite a balance with a number that just looks right.

## Scaling

One account is a natural partition: all holds on it go through one row. More workers don't remove that, because one shared balance still updates one at a time. Keep a transfer between two accounts in one database transaction when you can. Across separate systems, model pending states and compensating steps instead ([[Saga and TCC]]). Never approve a hold from a lagging read replica.

> [!important]
> Check and change the balance in the same statement. A read followed by a write lets two requests spend the same money.

## Sources

- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
