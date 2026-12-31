---
title: Payments
tags: [system-design]
date: 2026-10-26
description: A client key identifies one charge, a verified provider webhook is applied once, and an unknown outcome is reconciled.
---

A payment is a charge you start locally and a payment provider finishes somewhere else. The hard part is that the two can disagree, or the answer can get lost on the way back. Three rules keep money safe: one key per charge, apply each provider event once, and treat a lost answer as "unknown", never as "failed".

## One key per charge

The client sends an idempotency key and reuses it on every retry. The server stores that key, a hash of the request, and the payment attempt in the same database transaction ([[Idempotency]]).

- Same key, same request: return the stored attempt.
- Same key, different request: reject it as a conflict.
- Same key, still running: tell the caller to wait.

The attempt records the order, the amount in minor units (cents, not dollars), the currency, and the provider's id once it exists. The price is the snapshot taken at purchase.

Every retry to the provider uses the original attempt id. A new key means a new charge, so a retry must never mint one.

## The four states

Keep the states explicit ([[Order Management]]):

- **Pending**: the attempt is saved, and the provider has not answered.
- **Captured**: the provider confirmed the money was collected, and we recorded it.
- **Failed**: the provider refused this attempt.
- **Unknown**: we sent the request, but the answer was lost.

```mermaid
stateDiagram-v2
  [*] --> Pending: attempt saved
  Pending --> Captured: provider confirms
  Pending --> Failed: provider refuses
  Pending --> Unknown: answer lost
  Unknown --> Captured: reconciliation finds the charge
```

## Handling the webhook

The provider pushes an event when the bank decides. The handler does four things ([[Webhooks]]):

1. Check the signature against the raw body and the endpoint secret.
2. Check the amount, currency, and merchant match the attempt.
3. In one transaction, insert the event id under a unique constraint, move the attempt (say, pending to captured) only if it is still in the expected state, and write a [[Transactional Outbox]] row.
4. Return success only after that commit.

If the event id already exists, return success and change nothing. If the handler crashes before commit, the provider retries and the unique id absorbs the repeat.

Events can arrive out of order. Because the state change is conditional, a late "pending" event can't drag a captured payment backward. An event for an attempt we have never seen is kept and reconciled, not turned into a new charge.

## Unknown, then reconcile

A timeout, a dropped connection, or a crash after sending leaves the result unknown. Don't mark it failed, and don't retry under a new key. Instead, ask the provider about the original attempt id, and accept a late webhook for it ([[Saga and TCC]]).

For example: you send a $20 charge and the connection drops. Marking it failed and charging again could bill the customer $40. Querying the provider with the same attempt id tells you the first charge went through.

Reconciliation compares local attempts with the provider's records by attempt id and amount:

- **Provider has it, we don't**: repair through the same guarded state change the webhook uses.
- **We have it, provider doesn't**: flag it as a break for a person or a later file to resolve.

Log every repair. Don't decide an unknown attempt failed by reading a reporting replica; it may be behind.

## Where it sits in checkout

The charge is the hardest step to undo, so it goes last. Stock and coupon holds stay in place while the payment is unknown. They complete or release only once it is captured, refused, or cancelled ([[Ledger and Reservations]]).

> [!important]
> A lost answer is not a failure. Keep the payment unknown and ask the provider before charging again.
