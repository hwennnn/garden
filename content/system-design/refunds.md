---
title: Refunds
tags: [system-design]
date: 2026-10-26
description: A refund is admitted only when captured funds, minus amounts already refunded and still reserved, cover the request.
---

A refund gives back part or all of a captured payment. It is a new record linked to that capture, never an edit of it. The main danger is refunding more than was paid, which happens easily when two refund requests run at the same time.

## How much room is left?

A refund is allowed only if it fits in the room left on the capture:

```
room = captured − already refunded − reserved for refunds in flight
allow if request ≤ room
```

The "reserved" term is the one people forget. Without it, two concurrent refunds can both pass.

**Example.** A capture of 2,000 gets two refund requests of 1,500 each.

| Step | Captured | Refunded | Reserved | Room | Result |
|---|---|---|---|---|---|
| First request | 2,000 | 0 | 0 | 2,000 | reserves 1,500 |
| Second request | 2,000 | 0 | 1,500 | 500 | refused |

Without the reserved column, both requests would see 2,000 of room, and the customer would get 3,000 back.

## Check and reserve in one step

Do the check and the reservation in one conditional update: add the request to the reserved amount only where the room is big enough. If zero rows change, the room was too small or another refund got there first. Re-read the capture and return the current room ([[Locking]]).

Don't read the room in application code and then insert the refund. Two workers can read the same number and both insert.

```mermaid
flowchart TD
  Check[room covers the request?] -->|row updated| Reserve[amount reserved]
  Check -->|zero rows| Refuse[refused]
  Reserve --> Result[provider result]
  Result -->|confirmed| Done[add to refunded, release reservation]
  Result -->|refused| Release[release reservation]
```

This is the same hold pattern used for stock and cash ([[Ledger and Reservations]]). The capture row itself never changes. If a reversal is needed, it is a new entry that names the original.

## While the refund is in flight

Keep the reservation until the provider gives an answer. A timeout does not release it; if it did, a second refund could take the same room while the first is still at the provider.

Give each refund a stable id that survives retries: the capture id plus a refund number, unique in the database ([[Idempotency]]). Use that same id with the provider.

When the provider's webhook arrives, verify it and apply it once, like any provider event ([[Webhooks]]). "Apply" means one conditional change: the reserved refund becomes confirmed, or the reservation is released because the provider refused. A duplicate event returns the stored result.

If the outcome is unknown, reconcile by refund id and amount:

- **Provider succeeded, we have no confirmation**: complete it through the same conditional change.
- **We confirmed, provider has no record**: flag it as a break.

Neither case creates a second refund row.

## Gotchas

- The room is per capture. It is not the customer's wallet balance or a total across their orders.
- A refund on a different capture doesn't touch this one's room.
- Use the capture's currency and integer minor units (cents), so the math is exact.
- No refund can start while the capture itself is still unknown ([[Payments]]). There is nothing to subtract from yet.

> [!important]
> Count in-flight refunds as already spent. Reserve first, then call the provider.
