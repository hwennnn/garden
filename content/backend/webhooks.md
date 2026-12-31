---
title: Webhooks
tags: [backend]
date: 2026-10-26
description: A webhook is verified from its signature, then applied once, with the durable write committed before the success response.
---

A webhook is a callback the provider sends when something has already happened. The receiver verifies the signature, then applies the event once. The sender still has to remember the event across its own crashes. Both jobs matter, and neither can cover for the other.

## The sender remembers

The business change and the outbound event row commit in one local transaction. A relay publishes afterward. Publish can succeed more than once, and the process can die between publish and marking the row sent ([[Transactional Outbox]]). Commit-then-publish loses the event in that gap. Publish-then-commit can emit an event for a change that never committed. The receiver cannot repair a sender that forgot. The sender's record is what makes a later retry possible.

The event carries a stable id, the type, and the object it concerns. The sender retries while it lacks a success response. The receiver must tolerate those retries, and it must tolerate events arriving out of the order they were created.

## Verify, then apply once

Stripe's webhook docs are a good concrete example of signing:

- Each delivery has a `Stripe-Signature` header. You verify it with the **raw** body, that header, and your endpoint secret. If your framework re-encodes the body, verification fails, because the signature covers the exact bytes sent.
- The signature covers a timestamp. Stripe's libraries reject a timestamp more than five minutes old by default, which limits replay attacks.
- A retry is a new delivery with a new timestamp and signature.
- While rolling secrets, more than one can be active, and each produces its own signature.

Your handler should still check the amount, currency, and merchant against its own record ([[Idempotency]]).

Apply once by inserting the provider and event id under a unique constraint, in the same transaction as the guarded state change and any outbox row for later work. A duplicate insert means the event is already applied. Return success and stop. Two different event ids can still describe the same change to one object. Spot that case with the object id plus the event type, and keep the state transition conditional so a repeat cannot move state twice.

Return success only after that commit. A failure before commit returns a non-success, and the sender retries. Stripe also wants a fast 2xx, before any slow logic, so the request does not time out. Keep the commit small: the event id plus the state change. Anything slow goes through the outbox afterward.

Stripe does not promise to deliver events in the order they were created. The `created` timestamp is in seconds, so two events can share it. It is a poor dedupe key. The event id is the dedupe key. If a dependent object is missing locally, the handler can fetch it by the id in the event, or it can wait, rather than assuming an earlier event was lost forever.

## What the receiver stores

Keep the event id for as long as the sender may retry. Stripe retries a live-mode delivery for up to three days with exponential backoff. If you forget event ids sooner than that, an old retry gets applied again, unless the state machine refuses to move backward. A valid signature does not make an event new: a repeated id is still a duplicate.

[[Payments]] and [[Refunds]] are the usual local transitions. The webhook does not create a second charge or a second refund. It completes the attempt named in the event.

## Sources

- [Stripe webhook docs](https://docs.stripe.com/webhooks)
