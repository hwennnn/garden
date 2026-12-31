---
title: Distributed Transactions
description: Two-phase commit and its blocking window, how Spanner adds real-time order, when optimistic concurrency fits, and how these differ from consensus.
tags: [distributed-systems]
date: 2026-10-26
---

A **distributed transaction** makes one all-or-nothing decision across several servers. A bank transfer that debits an account on one shard and credits one on another is the classic case.

**Two-phase commit (2PC)** asks every participant to prepare, then tells them all to commit or abort.

Two terms get mixed up here. **Linearizability** is about single operations and real-time order. **Serializability** says a set of transactions gives the same result as some one-at-a-time order, which need not match wall-clock order.

## The 2PC uncertainty window

A participant that votes yes has durably promised it can commit later, and it keeps the locks or versions it needs. If every vote is yes, the coordinator durably records commit and announces it; otherwise it records abort.

| Crash point | Coordinator state | Participants | Safe action |
|---|---|---|---|
| Before prepare | begin only | none | Coordinator may abort |
| After both vote yes | no decision | prepared, holding resources | Wait, or run a defined termination protocol |
| After commit record, before messages | commit | prepared | Recovered coordinator resends commit |
| After one commit message | commit | one committed, one prepared | Decision stays commit |

No participant commits while another aborts. The cost is blocking: a prepared participant cannot infer abort from silence. Slow steps, like a slow external API call or waiting for a person, don't belong inside that window. A common alternative is one local transaction that records the new state plus an [[transactional-outbox|outbox]] row, with a retryable worker doing the remote effect under an [[idempotency|idempotency key]].

## 2PC vs consensus

- **2PC** makes every participant in one transaction agree on commit or abort, and can block if the coordinator fails.
- **Consensus** ([[raft|Raft]], Paxos) lets a replica group choose one value despite some failures. Replicated systems often use consensus to make the coordinator's decision itself fault tolerant.
- **Leader election** only picks who may coordinate.

## Spanner and OCC

Spanner combines replicated data, distributed transactions, and bounded clock uncertainty. **External consistency** is serializability that also respects real time: if one transaction finishes before another starts, the second is ordered later. TrueTime reports an interval containing the current time, and a commit wait ensures the commit timestamp is in the past before the client sees success.

**Optimistic concurrency control (OCC)** reads and computes without holding locks, then validates at commit that nothing it read has changed. It fits when conflicts are rare and recomputation is cheap. Under contention, repeated validation failures waste work and raise tail latency.

**Causal consistency** preserves cause-before-effect order while letting independent updates appear in different orders. It cannot enforce a single global budget or a unique owner.

> [!important]
> Reserve a budget in a short transaction, run the slow work outside it, and release or reconcile in another transaction. No lock should wait on a slow call or a person.

Related: [[saga-and-tcc|Saga and TCC]], [[cap-and-linearizability|CAP and Linearizability]], [[isolation-levels|Isolation Levels]].

## Sources

- [MIT 6.824 distributed-transactions notes](http://nil.csail.mit.edu/6.824/2020/notes/l-2pc.txt)
- [Spanner paper](http://nil.csail.mit.edu/6.824/2020/papers/spanner.pdf)
- [COPS paper](http://nil.csail.mit.edu/6.824/2020/papers/cops.pdf)
- [Percolator](https://research.google/pubs/large-scale-incremental-processing-using-distributed-transactions-and-notifications/)
