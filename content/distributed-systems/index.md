---
title: Distributed Systems
tags: [distributed-systems, hub]
date: 2026-10-26
description: "How systems built from many machines agree on facts, survive failures, and prove they recovered."
---

A distributed system is a set of machines that work together over a network that can drop, delay or reorder messages. The hard part is not speed. It is knowing which copy of a fact is true and proving the system is correct again after something breaks.

```mermaid
flowchart TD
  vocab["Shared vocabulary"] --> calls["Calls, leases, workflows"]
  vocab --> copies["Replication and partitions"]
  copies --> agree["Quorums, Raft, coordination"]
  calls --> apps["Worked designs"]
  agree --> apps
  apps --> ops["Streams and operations"]
```

## Shared vocabulary

A few words come up on almost every page here.

- **Source of truth**: the record that wins a disagreement. A log can own accepted facts and a ledger can own postings. A cache is only a replaceable copy. Two stores should not both own the same rule unless you design how they coordinate.
- **Four times**: event time (when a fact applies), publication time, ingestion time and processing time. They are not interchangeable.
- **Acknowledgement**: a success reply that names a durable point. "Accepted" is not "processed", "published" or "done externally".
- **Exactly-once**: only true inside a named boundary, such as one source and one sink. A broker transaction does not cover some other database.

## Calls, leases, and workflows

A remote call can succeed on the server and still look like a failure to the caller. So every retry needs a deadline, an owner and an ID the server can deduplicate on.

- [[remote-calls-and-deadlines|Remote Calls and Deadlines]]: absolute deadlines and who owns a retry.
- [[leases-and-fencing|Leases and Fencing]]: why a worker whose lease expired must be rejected at the resource it writes.
- [[durable-workflow-dag|Durable Workflow DAG]]: a task graph that survives crashes.
- [[temporal-workflows|Temporal Workflows]]: replay and deterministic orchestration, with [[temporal-activities|activities]] for external work and [[temporal-coordination|messages and child workflows]] for coordination.
- [[Rate Limiting]]: when to answer 429, using a token bucket.
- [[CDN]]: cache keys, freshness and serving stale content.

## Copies, partitions, and agreement

Copies and partitions buy scale, and each costs something.

- [[replication|Replication]]: lag, read-after-write and conflicting versions.
- [[partitioning|Partitioning]]: hash and range keys, hot keys, secondary indexes.
- [[cap-and-linearizability|CAP and Linearizability]]: what a network partition forces you to give up.
- [[failure-detection-and-gossip|Failure Detection and Gossip]]: a timeout is only a suspicion.
- [[quorums-and-anti-entropy|Quorums and Anti-Entropy]]: R + W > N, Merkle trees and repair.
- [[Raft]]: one leader, log replication and majority commit.
- [[coordination-services|Coordination Services]]: membership and ownership kept in a small, strongly consistent store.
- [[replicated-state-machines|Replicated State Machines]]: deduplicating retries and moving shards between groups.
- [[distributed-transactions|Distributed Transactions]]: two-phase commit, Spanner and optimistic concurrency.
- [[mapreduce-and-gfs|MapReduce and GFS]]: rerunning failed tasks without publishing partial output.

## Worked designs

These pages apply the ideas above to concrete systems. Their numbers and schemas are examples.

- [[Market Data Platform]]: a fresh live view next to a reproducible history.
- [[Reproducible Backtesting]]: pinning code, data and assumptions for one run.
- [[Ledger and Reservations]]: reserving cash in the same transaction that updates the balance.
- [[Order Management]]: tracking local intent and external execution as separate facts. A timeout is not a rejection.
- [[Feature and Model Serving]]: returning a prediction only when features, model version and freshness all match.
- [[Scale and Recovery]]: finding the first resource to saturate and proving the result is correct again.
- [[High QPS]]: a checklist for very high request rates.

They lean on [[Transactional Outbox]], [[Idempotency]] and [[Kafka]].

For public stories of how large production systems scaled, see [[production-scaling-case-studies|Production Scaling Case Studies]]: read replicas, sharding in stages, hot partitions, search indexes, online migrations, fleet upgrades, event pipelines, and global caching.

## Streams and operations

Derived views should be rebuildable, and a service needs numbers that say when it is unhealthy.

- [[event-time-and-watermarks|Event Time and Watermarks]]: replay, windows and late data.
- [[littles-law-and-slos|Little's Law and SLOs]]: load vs time in system, and error budgets.
- [[expand-contract-migrations|Expand-Contract Migrations]]: changing stored data without breaking running code.
- [[distributed-systems-gotchas|Distributed Systems Gotchas]]: common traps in one place.

## Key trade-offs

- **Cache vs source of truth**: read from the cache, but decide from the source of truth.
- **Retry vs duplicate**: only retry what the server can deduplicate.
- **Replicas vs freshness**: more replicas scale reads but can serve stale data.
