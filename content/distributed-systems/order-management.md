---
title: Order Management
tags: [distributed-systems]
date: 2026-10-26
aliases: [order management]
description: "Local intent and external execution are separate facts, and a timeout leaves submission unknown until reconciliation."
---

An order management system tracks two separate facts about each order: what you meant to do (intent) and what the broker or exchange actually did (execution). The key rule is that a timeout is a missing answer, not a rejection. The order may well have gone through.

The setting here is an ordinary backend talking to a broker, not a microsecond exchange gateway. Retry rules always depend on the broker's actual protocol.

## Who owns what

Your database is the source of truth for intent and for anything you observed. The broker is the source of truth for fills. Reconciliation joins the two views.

```mermaid
flowchart LR
  Intent[store intent] --> Risk[reserve risk]
  Risk --> Adapter[send to broker]
  Adapter --> Reports[store execution reports]
  Reports --> Reducer[compute order state]
  Reducer --> Recon[reconcile with broker]
```

Keep an explicit **unknown** state for orders whose outcome you haven't confirmed yet.

## Several statuses, not one string

Each part of an order changes on its own schedule. A partial fill survives a cancel, and asking to cancel is not the same as being cancelled.

| Part | States |
|---|---|
| Local admission | received, risk rejected, approved (can finish before anything is sent) |
| Submission | not sent, pending, acknowledged, unknown, rejected |
| Execution | filled quantity, average price, remaining quantity |
| Cancellation | none, requested, acknowledged, rejected |

Many ids are in play: client order id, broker order id, account, command id, report id. Scope each id to the account or client it belongs to. On a retry, compare the normalized request with the stored one. Check that the caller may act on the account, even if they know a valid order id.

## Timeout, then a retry

1. Store the intent with client order id `c17`.
2. Reserve risk capacity ([[Ledger and Reservations]]).
3. Send `c17`.
4. The broker accepts it, but the acknowledgement is lost.
5. Mark the submission as unknown.
6. Resolve it with the broker's status lookup, a report replay, or reconciliation.

Sending a fresh `c18` can create a second order. Resending `c17` is safe only if the broker deduplicates on that id. If the broker offers no status lookup and no dedupe, keep the order as unknown. No client code can create exactly-once delivery at an external broker.

A [[Transactional Outbox|transactional outbox]] makes the "send this order" step durable. A crash between send and acknowledgement still means a resend, so the broker's rules still matter.

## Worked example: cancel race

| Event | Filled | Open |
|---|---|---|
| Order for 100 | 0 | 100 |
| 40 fill | 40 | 60 |
| Cancel sent, 10 more fill first | 50 | 50 |
| Cancel takes effect | 50 | 0 (50 cancelled) |

The final state is 50 filled and 50 cancelled, not the 40 the screen last showed. Release reserved funds from the reconciled remaining quantity, not when the user clicks cancel.

A stale snapshot must never lower a known filled quantity. Busted (reversed) trades are the explicit exception, so a plain `max()` over fill totals isn't always right.

## Fencing and degraded modes

A kill switch can stop new submissions right away. Cancelling orders already live at the broker still depends on the broker. Two processes that each believe they hold a lease can both submit after a network partition, so lease expiry alone is not [[leases-and-fencing|fencing]].

If the risk service is down, a cautious policy rejects new exposure but still allows cancels. Pick the degraded behavior per action, not one rule for everything.

> [!important]
> Alert on orders stuck in unknown, even when every API returns 200. Risk limits span the whole account, so partitioning by instrument doesn't give one partition ownership of the limit.
