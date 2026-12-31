---
title: Settlement
tags: [system-design]
date: 2026-10-26
description: Settlement records obligations, nets them, and moves the remaining cash once.
---

Settlement is how two parties turn many small "I owe you" records into one real money transfer. Each side records what it owes, opposite debts cancel out (netting), and cash moves once for what's left. The rules below are a design pattern; fees, tax, and settlement cycles depend on the business.

## Record what is owed

An **obligation** is a promise to pay created by an earlier event: a captured payment, a confirmed refund, a coupon discount, a seller's share. The journal records each event, and a projection answers "how much is owed?". The projection must be rebuildable from the journal ([[Ledger and Reservations]]).

Each obligation names:

- the two parties
- the currency
- the direction (who pays whom)
- the event that created it

Take the direction from the event type, not from the sign of a number in a file. External reports often use different signs for refunds, fees, and payouts. Store their raw reference, but keep your own direction.

Never edit an obligation. To fix a mistake, add a new entry that points at the old one. Editing yesterday's row deletes the history the next reconciliation needs.

## Net, then move cash once

```mermaid
flowchart TD
  Open[open obligations] --> Net[net the remainder]
  Net --> Record[settlement record]
  Record --> Move[one cash movement]
  Move -->|confirmed| Settled[obligations settled]
  Move -->|refused| Open
```

A small example. A marketplace owes a seller 100 for sales and the seller owes the marketplace 15 in fees and 5 for a refund. Netting gives one payment of 80, not three separate transfers.

The netting run writes a **settlement record**: which obligations it included and the remainder it will pay. That record is unique for the parties, currency, and cutoff. If the run retries, it finds the same record and does not pay again ([[Idempotency]]).

The cash transfer uses the settlement id as its provider key. If its result is unknown, reconcile it like any other payment ([[Payments]]).

While the transfer is in flight, its obligations are marked as belonging to that settlement, so a second run can't include them. If the transfer is refused, a conditional update releases them back to open, exactly once.

One settlement means one transfer of the remainder, not one per order. Some products pay per order instead. Then each order gets its own settlement record, still paid once. Mixing both styles in one run pays twice.

## Reconcile at a cutoff

A **cutoff** is a time both sides agree to close the books. Events after it belong to the next run.

At the cutoff, compare your obligations and transfers with the provider's or custodian's record. Store the run, the matched ids, the mismatches (breaks), and how each was resolved. A break is:

- a missing transfer
- an amount that differs
- an obligation that only one side has

Fix a break with a new entry or by finishing the existing transfer. Never overwrite a balance with a number that just looks right ([[Ledger and Reservations]]).

Replaying an old file is safe when you match by settlement id and source event id. If an old file is allowed to create new ids, it will pay again.

## What to trust

Wallet balances, dashboard totals, and cached sums are views you can rebuild. Settlement reads only the journal and the provider's record.

When the obligations and the cash account live in different systems, use a saga ([[Saga and TCC]]). The transfer is the hardest step to undo, so it runs only after the obligations are saved, and a failed transfer is undone with an explicit release.

> [!important]
> Make the settlement record unique before moving money. A retry should find the record, not pay again.
