---
title: Saga and TCC
tags: [backend]
date: 2026-10-26
description: Local transactions with compensations, or try then confirm or cancel, for work that cannot share one database commit.
aliases: [saga, TCC]
---

A **saga** is a chain of local transactions. Each step commits on its own, and if a later step fails, you run **compensations** for the earlier steps in reverse order. **TCC** (try, confirm, cancel) first reserves a resource, then either confirms or cancels the reservation. Both are ways to do work that spans services when you cannot wrap it in one database commit.

## Try one database first

If an order and its stock reservation live in the same database, one transaction commits both, and none of this is needed. Split into services only when ownership or scale calls for it. Once the work crosses services, prefer a saga or TCC plus a [[Transactional Outbox|transactional outbox]] over two-phase commit.

**Two-phase commit** (2PC) has a coordinator ask every participant to vote, then tell them all to commit. After a participant votes yes, it holds its locks and cannot decide alone. If the coordinator dies before announcing the decision, participants wait "in doubt", still holding locks. That is why 2PC is called blocking. Three-phase commit tries to fix this but is still unsafe under network partitions and is rarely used.

## How a saga runs

Take an order flow: create the order, reserve stock, take payment, issue a voucher.

```text
create order -> reserve stock -> capture payment -> issue voucher
                     ^                 |
                     |   payment fails |
release stock  <-----+-----------------+
cancel order
```

Each step commits locally. If payment fails, the saga releases the stock and cancels the order. Other requests can see the in-between states, because a saga has no global isolation.

Ways to live with that:

- **Semantic lock**: mark the record `PENDING` so other code knows it is in flight.
- **Commutative updates**: design updates so their order does not matter.
- **Re-read before acting**, and write with a version check.
- **Put the hardest-to-undo step last.** Capturing a payment is hard to reverse, so do it after the steps that are likely to fail.

Compensations must be [[Idempotency|idempotent]] and must always be able to finish, by retrying or by handing off to a person.

**Orchestration** means one coordinator calls each step in turn. A workflow engine such as Temporal, or Seata's Saga mode, keeps the flow in one place. **Choreography** means each service reacts to the previous service's events, which makes loops and missing steps harder to see.

Seata also has an **AT mode**: it records before and after images of each row in an undo log, commits locally right away, and restores the before images on a global rollback. A global lock stops other transactions from writing the same rows in the meantime. It only works through Seata's data-source proxy, and the global lock lowers throughput.

## TCC

Each participant exposes three operations, and all three must be idempotent:

- **Try** reserves the resource (hold 1 unit of stock, freeze 50 of a balance).
- **Confirm** turns the hold into a real change.
- **Cancel** releases the hold.

```mermaid
flowchart LR
  Try[Try reserves] --> Confirm[Confirm completes]
  Try --> Cancel[Cancel releases]
```

Two edge cases come from lost or slow network calls:

- **Empty rollback**: Cancel arrives but Try never ran. Cancel should succeed as a no-op and record that it happened.
- **Hanging** (also called suspension): Try arrives *after* Cancel. Try must see that record and refuse, or the hold is never released.

A small table handles both: `tcc_branch(xid, branch_id, state)`. Cancel with no row inserts a `CANCELLED` row. Try that finds `CANCELLED` refuses. Confirm and Cancel check the state before doing anything twice. Seata calls this the TCC fence.

| | Saga | TCC |
|---|---|---|
| Shape | local commits, then compensations | try, then confirm or cancel |
| What others see | in-between states | a hold that is not yet spent |
| Good for | long flows like fulfillment and refunds | coupons, stock, balances |

Pick a saga when the flow is long and seeing in-between states is acceptable. Pick TCC when a hold must not look spent until it is confirmed.

## Payments in the middle

A payment can succeed even after the saga decided to cancel. Then a compensation (a refund) follows. A payment call that times out is **unknown**, not failed. Do not start a second charge. Query the provider with the original merchant order number, and still accept a late callback. Daily reconciliation compares your records with the provider's file by transaction id and amount, and any fix is audited and idempotent.

Design the failure path as carefully as the happy path. A compensation that is not idempotent will refund twice.

## Sources

- [Pattern: Saga (microservices.io)](https://microservices.io/patterns/data/saga.html)
- [Seata TCC mode](https://seata.apache.org/docs/user/mode/tcc/)
- [Seata AT mode](https://seata.apache.org/docs/user/mode/at/)
- [Seata TCC fence](https://seata.apache.org/blog/seata-tcc-fence/)
