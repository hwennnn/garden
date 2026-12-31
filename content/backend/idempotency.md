---
title: Idempotency
tags: [backend]
date: 2026-10-26
description: A retry of the same operation has one business effect when the key and the effect commit in one database transaction.
aliases: [deduplication, idempotency key]
---

An operation is idempotent when doing it twice has the same effect as doing it once. You usually cannot stop duplicates from arriving, so you make the second one harmless.

Duplicates come from client retries, producer retries, at-least-once delivery, replays and webhook resends. The main rule: store the dedup key in the **same database** as the effect, so both commit in one transaction.

## Example: creating an order

A shopper's checkout retries, and we must not create two orders.

1. The client sends `POST /orders` with an `Idempotency-Key` header, a UUID it reuses on every retry.
2. The server inserts a row `idem(key, user_id, req_hash, status)` with `UNIQUE(user_id, key)`.
3. If the insert wins, do the work, then save `DONE` and the response.

```mermaid
flowchart TD
  R[request with key] --> I{insert key row}
  I -->|new| W[do the work, save DONE + response]
  I -->|exists| S{row status}
  S -->|PROCESSING| P[409 or retry later]
  S -->|DONE, same body| D[return stored response]
  S -->|different body| C[422 conflict]
```

A repeat with a **different** body is an error (the proposed IETF standard uses 422). Never replay the old response for a new request.

A worker can crash and leave the row stuck in `PROCESSING`. Store a lease time on it so another worker can take over later. Whatever the work calls downstream must be idempotent too.

Keep keys at least as long as clients may retry: about 24 hours to 7 days for APIs, longer for money. Store prices and amounts as whole minor units (such as cents), not floats. A double holds only about 15 to 17 significant digits.

## Three layers

| Layer | Example | Strength |
|---|---|---|
| Form token | Delete a one-time token on submit, stops a double-click | Weak |
| Dedup table | The `idem` table above, for generic APIs and consumers | Good |
| Unique business key | `order_no`, `(provider, provider_txn_id)`, `(order_id, refund_seq)` | Strongest, the rule lives on the data |

## Conditional updates

A state change is idempotent when it only applies from the expected state:

```sql
UPDATE orders SET status = 'PAID'
WHERE id = ? AND status = 'PENDING_PAY';
```

Zero rows updated means it already happened, or the move is not allowed. Re-read the row and return its current state. See [[Locking]].

If a dedup row has expired and an old event shows up, a version check (`WHERE version < :v`) stops it from moving the state backward.

## Webhooks and consumers

1. Verify the signature, then the amount, currency and merchant.
2. In one transaction: insert an inbox row with `UNIQUE(provider, event_id)`, apply the conditional update, and write the [[Transactional Outbox|outbox]] row.
3. Return 200 only after the commit, so the sender retries on failure. On a duplicate, return 200 straight away.

Kafka's idempotent producer only removes that producer's own retries. A client that resubmits still sends a new message, so the consumer still has to dedupe ([[Kafka]]).

## Gotchas

### Redis as the only guard
**Symptom:** duplicates slip through after a failover.

**Cause:** `SET NX` with a TTL can lose the key on failover or eviction, and a crash right after the set can block the request until the TTL ends.

**Fix:** use Redis as a fast first check only. The database unique index decides.

### Bloom filters drop real items
**Symptom:** a new payment is ignored.

**Cause:** a Bloom filter can say "seen" for something new.

**Fix:** use it only as a "definitely new, skip the lookup" check, and confirm every "maybe seen" in the exact store.

### Dedup tables grow forever
**Symptom:** the table keeps growing.

**Cause:** nothing deletes old keys.

**Fix:** drop old partitions after the retry window. A natural business key needs no extra cleanup, since it lives on the business row.

> [!important]
> Commit the key and the effect together. A key stored anywhere else can drift from what actually happened.

## Sources

- [The Idempotency-Key HTTP header (IETF)](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/): UUID keys, 422 for a reused key with a new body, 409 while the first request is still running
- [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests): keys kept for at least 24 hours
- [Kafka producer configs: enable.idempotence](https://kafka.apache.org/42/configuration/producer-configs/): idempotence covers the producer's own retries
