---
title: Scale and Recovery
tags: [distributed-systems]
date: 2026-10-26
aliases: [scale and recovery]
description: "Find the resource that runs out first, decide how the system behaves while it is out, and prove results are correct again after recovery."
---

Scaling and recovery come down to three questions. Which resource runs out first? What does the system do while it is out? And how do you prove the results users see are correct again? The numbers below are planning examples, not measurements.

## Pick the store for the rule

Choose storage by the rule it has to protect:

- A relational transaction fits several records that must agree.
- An append-only log fits replay within one partition.
- Columnar files fit large scans over data that doesn't change.
- A cache fits a repeated query where some staleness is fine.

**RPO** (recovery point objective) is how much data you can afford to lose. **RTO** (recovery time objective) is how long recovery may take. Set both per kind of data: a cache can be rebuilt, committed ledger entries can't. Replication is not a backup, because a bad write copies to every replica.

## Capacity math

[[littles-law-and-slos|Little's law]] says `L = λW`: items in the system equal arrival rate times time spent. It only holds when the system is stable. If work arrives faster than you can serve it, the queue just keeps growing.

| Question | Math | Result |
|---|---|---|
| Workers for 100 jobs/s at 0.2 s each | 100 × 0.2 | 20 busy workers |
| Same, planning for 70% utilization | 20 / 0.7 | start near 29 |
| Backlog at 100k/s in, 60k/s served | 40k/s × 60 s | 2.4 million after a minute |
| Drain once arrivals drop to 20k/s | 2.4M / (60k − 20k) | about another minute |

Two lessons from the backlog row. An autoscaler that takes ten minutes doesn't help with the first minute, so queue retention and admission control have to cover it. And ten long jobs can hurt more than a thousand short ones, so watch the age of the oldest item, not only the count.

Connections add up too. 100 app replicas × 30 connections each is 3,000 database connections. Scaling the app out can knock over the database. Cap the [[connection-pooling|pools]] and reject early instead of letting every request hold a connection.

## Hot keys and migrations

Hashing spreads many keys across partitions. It can't split one hot key, such as a single account whose balance must be updated in order ([[Ledger and Reservations]]). A limit that spans all accounts still crosses partitions. You can enforce it centrally, hand each partition a budget, or use cautious per-partition limits and reconcile later. Each choice trades throughput against consistency.

Change data shape with [[expand-contract-migrations|expand, migrate, contract]]:

```mermaid
flowchart LR
  Expand[add the new field] --> Dual[code reads both shapes]
  Dual --> Backfill[backfill with checkpoints]
  Backfill --> Switch[switch reads]
  Switch --> Contract[drop the old field]
```

Rollback has to cope with rows already written in the new shape.

## Health probes and shutdown

- **Readiness**: this process can take its normal work right now.
- **Liveness**: a restart might fix this process.

Don't tie liveness to a shared database. If the database goes down, every replica restarts at once. On shutdown, stop taking new work, then finish or hand back what you hold. Never acknowledge unfinished work just to exit faster.

## Proving recovery

After a failover, [[leases-and-fencing|fence]] the old writer before the new one writes. A replayable log only helps if it still covers the missing interval and the consumer applies it correctly. Test your restores, don't assume them.

Example: p99 latency rises after you add replicas. Check pool counts, lock waits, and query time. If useful throughput fell while connection contention rose, the extra replicas made things worse. Cap concurrency or roll back, then check throughput, tail latency, and queue drain.

> [!important]
> Healthy CPU and latency graphs don't prove correct results. Watch the signals that mean "wrong", such as unbalanced ledger postings, sequence gaps in a feed, or orders with an unknown outcome. Kubernetes can restart and roll out processes, but it knows nothing about idempotency or transactions.
