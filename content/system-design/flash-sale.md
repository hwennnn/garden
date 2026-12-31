---
title: Flash Sale
tags: [system-design]
date: 2026-10-26
description: One conditional stock decrement, a queue in front of the hot row, and a client key so a retry does not create two orders.
---

A flash sale sells a small, fixed stock of one product (SKU) to a sudden crowd of buyers. It stays correct when three things hold together:

- The database lowers the stock in one conditional write.
- A queue sits in front of that hot row.
- An idempotency key turns retries of the same purchase into one order.

## One conditional decrement

The stock decision is a single update. It lowers the available count only if the row still has enough, and the database reports how many rows changed:

```sql
UPDATE stock
SET available = available - 1
WHERE sku = 'sku-1' AND available >= 1;
-- 1 row changed: you got it. 0 rows: sold out.
```

Zero rows means the stock is gone, or another buyer took the last unit while this one waited. Never read the count into application code, decide, and write a new count back. Two workers can both see the same count and both think they won ([[Locking]]).

The decrement, the order, and the idempotency row commit in one transaction. A crash rolls all three back. A committed sale has both a reduced count and an order. A failed sale has neither.

A `CHECK (available >= 0)` constraint is a useful backstop on engines that enforce it, but it doesn't replace the conditional update. The update is what turns a lost race into a clean zero-row result.

## A queue in front of the hot row

One product row means every buyer waits on the same lock. Under a burst, those waits turn into a flood of retries, and the retries make the row even hotter.

So put a queue in front of the row. Requests go into the queue, and a few workers pull from it and run the conditional update. The queue is a waiting room, not the stock count. Don't tell the buyer they succeeded when the request is queued. Success is the committed update.

```mermaid
flowchart TD
  Admit[admit into the queue] --> Decrement[conditional decrement]
  Decrement -->|rows changed| Commit[commit stock, order, and key]
  Decrement -->|zero rows| Sold[sold out]
  Commit --> Stored[stored order]
  Crash[worker crash] --> Admit
  Retry[same key] --> Stored
```

If a worker crashes, the request goes back on the queue. The idempotency key makes that safe: a second worker that picks up the same key finds the finished order and returns it.

A quick pre-check counter in [[Redis]] can turn away obvious misses before they reach the database. But eviction or failover can lose that counter, so the database update stays the source of truth. The same goes for idempotency keys: Redis can filter early, but the database decides ([[Idempotency]]).

## One order per retry

The order `POST` carries a client-generated key, and the client reuses it on every retry. The database keeps one row per buyer and key, with a hash of the request body:

| Retry sees | Response |
|---|---|
| Same key, same body, finished | The stored order |
| Same key, different body | Conflict error |
| Same key, still in progress | Wait or retry later |

A lease lets another worker take over an attempt whose worker crashed ([[Idempotency]]).

Keep the key at least as long as clients and the queue might retry. A new key for the same click creates a second order if the first one already committed. Copy the price (in minor units, like cents) and eligibility onto the order at purchase time, so a later catalog edit doesn't change the sale.

> [!important]
> Zero rows changed means sold out. That's a normal answer, not a reason to retry the update with a new key.
