---
title: Multi-tenant Fair Scheduling
description: Sharing workers and rate limits across tenants so one heavy tenant can't starve the others, using per-tenant queues, round robin, weights, and caps.
tags: [agent-infra-engineering, distributed-systems]
date: 2026-10-28
---

Fair scheduling decides whose work runs next when many tenants share the same workers. With one first-in-first-out queue, a tenant that submits a 100,000-trace eval puts everyone else behind it for hours. Fairness means each active tenant keeps making progress.

## Per-tenant queues plus round robin

Give each tenant its own logical queue and let the dispatcher take from them in turn. Plain round robin is fair by job count, which is unfair if jobs differ in size.

**Deficit round robin** fixes that. Each tenant gets a "quantum" of credit per round and spends it by job cost (tokens, seconds, or spans). A tenant with a big job waits until it has saved up enough credit. Weights let a paid tier get a larger quantum.

```mermaid
flowchart LR
  A[tenant A queue] --> D[dispatcher: deficit round robin]
  B[tenant B queue] --> D
  C[tenant C queue] --> D
  D --> W[shared workers]
  D --> L[per-tenant concurrency caps]
```

## Caps and shuffle sharding

Fair order isn't enough if one tenant can still hold every worker. Add a per-tenant concurrency cap so no tenant runs more than N jobs at once.

Kubernetes' API Priority and Fairness is a well-documented example. It groups requests into priority levels, uses fair queuing inside each level, and uses **shuffle sharding**: each flow hashes to a small random set of queues, so a noisy flow fills only its own few queues.

## Where it shows up

- Eval and scoring workers.
- Outgoing LLM calls, where the shared resource is the provider rate limit ([[llm-calls-at-scale|Near-real-time LLM Scoring]], [[rate-limiting|Rate Limiting]]).
- Ingest, where one tenant's burst shouldn't push others into `429`s ([[otel-trace-ingestion|OpenTelemetry Trace Ingestion]]).

> [!important]
> Measure fairness per tenant: queue wait time at p50 and p99 for each, not one global number.

## Projects

- Simulate three tenants, one sending 100x more work, against one FIFO queue and then against deficit round robin. Plot each tenant's wait time.
- Add weights and a concurrency cap, and show the heavy tenant still uses spare capacity when others are idle.

## Sources

- [Deficit round robin](https://en.wikipedia.org/wiki/Deficit_round_robin)
- [Kubernetes API Priority and Fairness](https://kubernetes.io/docs/concepts/cluster-administration/flow-control/)
- [Shuffle sharding explained](https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/)
