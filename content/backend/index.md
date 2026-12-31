---
title: Backend
tags: [backend, hub]
date: 2026-10-26
description: How one business effect is applied once, published after a local commit, and coordinated when steps do not share a database.
---

This section is about making each business action happen once, even when requests retry and messages arrive twice. It covers how to apply a change once, tell other services about it, and coordinate steps that live in different databases.

```mermaid
flowchart LR
  Req[request] --> Idem[apply once]
  Idem --> Out[commit + outbox row]
  Out --> Bus[publish to Kafka]
  Bus --> Cons[idempotent consumer]
  Cons --> Saga[next step of a saga]
```

## Applying a change once

Retries and duplicate messages will arrive, so each change needs a key and a guarded update.

- [[Idempotency]]: keys, request hashes and conditional updates that make a retry harmless.

## Telling other services

Commit the business change and an event row together, then publish. The publish can still repeat, so consumers dedupe.

- [[Transactional Outbox]]: one local commit, then at-least-once publishing.
- [[Kafka]]: partitions, offsets, and what "exactly-once" does and does not cover.
- [[Publish-Subscribe]]: how topics deliver to many subscribers.

## Steps across services

A long flow that cannot share one commit needs a plan for undoing steps.

- [[Saga and TCC]]: undo steps after the fact (saga), or hold resources first and confirm later (TCC).

## Calls, pools and callbacks

- [[REST APIs]]: which HTTP methods are safe to retry, and when you need a key.
- [[gRPC]]: protobuf services and four kinds of call over HTTP/2.
- [[Connection Pooling]]: how PgBouncer shares database connections, and what each mode breaks.
- [[Webhooks]]: verify the signature, then apply the event once.
- [[load-balancing|Load Balancing]]: L4 vs L7, weighted round robin, and finding the bottleneck.

## Inside one service

- [[Redis]]: caches, counters and locks, and what must stay in the database.
- [[Go Concurrency]]: goroutines and channels.

## Key trade-offs

- **At-least-once vs exactly-once**: deliver at least once and dedupe in the consumer. Effects outside Kafka are never exactly-once for free.
- **Saga vs TCC**: use a saga for a long flow like order fulfillment. Use TCC when a held amount must not look spent yet.

A good reading order is [[Idempotency]], then [[Transactional Outbox]], then [[Saga and TCC]], then [[Kafka]]. For the full staged path from OS and SQL to distributed backends, see the [[paths/systems|Systems and Backend Roadmap]].
