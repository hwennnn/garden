---
title: Coupons
tags: [system-design]
date: 2026-10-26
description: A voucher moves from available to redeemed in the same transaction as the order, and that move happens at most once.
---

A single-use coupon is a voucher that can be redeemed once. The voucher flips from available to redeemed in the same transaction that creates the order. Either both commit, or neither does, so a second checkout finds the voucher already used.

## Redeem with a conditional update

Change the voucher to redeemed only if it is still available, belongs to this merchant, and is being used for this order:

```sql
UPDATE vouchers
SET status = 'redeemed', order_id = :order_id
WHERE id = :voucher_id
  AND merchant_id = :merchant_id
  AND status = 'available';
```

If zero rows change, the voucher was already used, belongs to someone else, or isn't available. Re-read it and return its current state. Don't check the status in application code and then write "redeemed"; two requests can both pass that check ([[Locking]]).

```mermaid
flowchart TD
  Update[conditional update from available] -->|1 row| Commit[commit order and redemption]
  Update -->|0 rows| Already[already redeemed]
  Crash[crash before commit] --> Available[voucher stays available]
  Commit --> Stored[stored order]
```

## One transaction

The voucher update, the order insert, and the idempotency row all go in the same database transaction. The idempotency key is the buyer's key for this checkout, or the voucher id itself when a voucher is single-use. A retry with the same key returns the stored order and redemption ([[Idempotency]]).

The order stores the discounted amount in minor units (cents), taken at purchase. The voucher row stores which order used it. Together, those two rows explain the discount later.

## Two checkouts, one voucher

Two checkouts that name the same voucher line up on that row. One update matches and commits. The other matches zero rows and creates no order. Once the winner commits, the voucher stays redeemed.

If the process crashes mid-transaction, nothing commits and the voucher stays available. The client retries with the same key, and that retry is a fresh attempt, not a second redemption.

If you keep a separate dedupe table, its rows must outlive the retry window. After that, the voucher's status is still the guard: an old retry that finds "redeemed" never flips it back.

## When the voucher lives in another service

If a separate voucher service owns its own database, the order and the redemption can't share one commit. Use try, confirm, and cancel instead ([[Saga and TCC]]):

- **Try** places a hold that doesn't count as redeemed yet.
- **Confirm** turns the hold into a redemption.
- **Cancel** releases the hold.

All three must be idempotent.

A cancel can arrive before its try, if the try call got lost. The cancel succeeds with nothing to release and records that it happened. A try that shows up afterward must see that record and refuse, or the hold never goes away. Confirm checks the hold exists before acting.

Payment timeouts matter here too. If the charge is unknown, keep the voucher held. Releasing it on a timeout can let the same voucher be used twice if the first charge later succeeds ([[Payments]]).

> [!important]
> Redeem the voucher with a conditional update inside the order's transaction. Never check-then-write.
