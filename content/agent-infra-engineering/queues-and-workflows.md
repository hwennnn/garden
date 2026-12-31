---
title: Queues and Workflow Engines
description: Using RabbitMQ and Temporal for background work, with timeouts, retries, idempotent state changes, effectively-once results, and dead-letter retry flows.
tags: [agent-infra-engineering, distributed-systems]
date: 2026-10-28
---

A queue hands one message to one worker. A workflow engine also remembers which step a multi-step job reached.

Eval pipelines need both. A queue suits many small, independent jobs. A workflow suits "score these 10,000 traces, then aggregate, then notify".

## RabbitMQ in brief

A producer publishes to an exchange, which routes to queues. A consumer gets a message and later acks it. If the consumer dies before acking, the message is delivered again, so delivery is at least once.

A message is **dead-lettered** to a dead-letter exchange when it is rejected without requeue, its TTL expires, the queue is over its length limit, or a quorum queue's delivery limit is passed. Since RabbitMQ 4.0, quorum queues default to a delivery limit of 20, which stops a "poison" message from looping forever.

## Temporal in brief

In Temporal, a workflow is ordinary code whose progress is saved as an event history. If a worker crashes, another replays the history and continues. Workflow code must be deterministic; anything that touches the outside world (an HTTP call, an LLM call, a database write) goes in an **activity**.

Activities retry by default: 1 s initial interval, 2.0 backoff coefficient, capped at 100 s, unlimited attempts. Bound them with timeouts instead of attempt counts:

- **Start-To-Close**: how long one attempt may run.
- **Schedule-To-Close**: total time across all attempts.
- **Heartbeat**: how long a long activity may go silent before it counts as failed.

Mark errors that will never succeed (bad input) as non-retryable.

For more on Temporal, see [[temporal-workflows|Temporal Workflows]] (replay, caching, payload limits), [[temporal-activities|Temporal Activities]] (heartbeats and retry timeouts) and [[temporal-coordination|Temporal Coordination]] (signals, queries, child workflows).

## Effectively once

No system can promise a side effect happens exactly once across a crash. What you can build is effectively once: the effect may be attempted twice, but the second attempt changes nothing.

- Give every job an ID and store results keyed by it ([[idempotency|Idempotency]]).
- Make state changes conditional: `UPDATE ... SET status='scored' WHERE id=? AND status='running'`. A replay finds the row already moved and does nothing.
- Pass an idempotency key to outside APIs that support one.

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running: lease taken
  running --> scored: success
  running --> queued: lease expired
  running --> failed: non-retryable
  failed --> queued: DLQ replay
  scored --> [*]
```

## Partial failures and DLQ retries

A batch of 10,000 scores where 37 fail should not be retried as a whole. Record per-item status, finish what worked, and park the rest. A reconciler then compares "should exist" with "does exist" and requeues the gap.

A dead-letter queue is only useful if someone drains it. A small replay workflow reads dead letters, groups them by error, lets an operator fix the cause, and requeues with a fresh attempt count. Keep the original error and attempt history on the message.

> [!important]
> Retries are safe only when the step they repeat is idempotent. Design the state change first, then add retries.

## Try it

- Build a RabbitMQ consumer with a quorum queue and a dead-letter exchange. Make 1% of messages throw and watch them land in the DLQ after the delivery limit.
- Write a Temporal workflow that fans out scoring activities over a list of trace IDs, kills the worker mid-run, and checks no trace was scored twice.

## Sources

- [RabbitMQ dead letter exchanges](https://www.rabbitmq.com/docs/dlx)
- [RabbitMQ quorum queues and delivery limit](https://www.rabbitmq.com/docs/quorum-queues)
- [RabbitMQ consumer acknowledgements](https://www.rabbitmq.com/docs/confirms)
- [Temporal retry policies](https://docs.temporal.io/encyclopedia/retry-policies)
- [Temporal activity timeouts](https://docs.temporal.io/encyclopedia/detecting-activity-failures)
- [Temporal workflow determinism](https://docs.temporal.io/workflow-definition#deterministic-constraints)
