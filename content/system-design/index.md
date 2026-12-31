---
title: System Design
tags: [system-design]
date: 2026-10-26
description: How a checkout reserves stock, takes payment, refunds and settles without double-charging on retry, plus shared services like async jobs, caches and sandboxes.
---

System design is about building services that stay correct when requests are retried, time out, or arrive twice. Most of these pages follow one example, an online checkout, because it hits every one of those problems.

A checkout has four steps. Each step writes a record, and a later step only trusts an earlier one once that record is safely stored.

```mermaid
flowchart LR
  Request[request] --> Reserve[reserve stock]
  Reserve --> Pay[pay]
  Pay --> Settle[settle]
  Pay -.-> Refund[refund]
```

The client sends a key with the request and reuses it on every retry. That one key is what stops a retry from creating a second order, a second hold, or a second payment.

## Reserving stock

This is where two buyers fight over the last unit, so the write must be a single check-and-change.

- [[Flash Sale]]: a buyer wins stock through one conditional decrement. A queue in front of the hot row keeps the database from being flooded.
- [[Coupons]]: a voucher moves from available to redeemed in the same transaction as the order, at most once.

If the update changes zero rows, the stock or voucher was already taken. The caller re-reads and returns the current state. See [[Locking]] and [[Idempotency]]. When the stock lives in a different database from the order, the hold becomes a try, then a confirm or a cancel ([[Saga and TCC]]).

## Paying and refunding

Money calls go to an outside provider, and a timeout there tells you nothing about whether the charge happened.

- [[Payments]]: one charge per client key. On a timeout you ask the provider about that same attempt instead of charging again. The provider's callback is a [[Webhooks|webhook]], checked and applied once.
- [[Refunds]]: a refund is allowed only if the captured amount, minus what was already refunded or is being refunded, still covers it ([[Ledger and Reservations]]).

To change data and send an event without losing either, write both in one transaction with a [[Transactional Outbox]]. The event can still be published more than once, so receivers must handle duplicates.

## Settling

The last step works out who owes whom and moves the money once.

- [[Settlement]]: record what each side owes, net those amounts, and move the remainder in one payment. Reconciliation compares your records with the provider's and keeps every mismatch. A fix is a new entry, never an edit.

[[Order Management]] uses the same idea for orders sent to a broker: keep what you meant to do apart from what the broker actually did.

## Shared services

The same rules (retries are normal, duplicates must be harmless) apply to infrastructure that many products share.

- [[async-jobs|Async Jobs]]: accept long work with a 202 response and run it at least once under leases.
- [[cache-stampede-and-degradation|Cache Stampede and Degradation]]: stop one hot cache key from overwhelming the backend.
- [[untrusted-code-sandbox|Untrusted Code Sandbox]]: run untrusted code in fresh microVMs. [[microvm-sandbox-internals|How MicroVM Sandboxes Work]] covers the Linux pieces behind them, and [[sandbox-runtime-comparison|Sandbox Runtime Comparison]] compares containers, gVisor, Kata Containers, and Firecracker. [[network-first-agent-sandboxing|Network-First Agent Sandboxing]] covers default-deny L4/L7 egress filtering, credential swapping, and why filesystem-only sandboxes leak. [[sandbox-snapshots-and-warm-pools|Sandbox Filesystem Snapshots and Warm Pools]] covers CoW filesystems, snapshot restore hazards, warm pool sizing, and hibernation.
- [[headless-browser-fleets|Headless Browser Fleets]]: scale Playwright and Chromium workers with warm pools, non-root isolation, and deterministic rendering.
- [[code-search|Code Search]]: search code across many repositories, with results tied to one commit and permissions checked at query time.

## Where to start

Start with [[design-before-code|Design Before Code]] for the 7 rules and 12-point pre-code checklist, then read the checkout in order: [[Flash Sale]], [[Coupons]], [[Payments]], [[Refunds]], and [[Settlement]]. For a full zero-to-advanced study path across OS, databases, backend, and distributed systems, follow the [[paths/systems|Systems and Backend Roadmap]].
