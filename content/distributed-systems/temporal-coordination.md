---
title: Temporal Coordination
description: Signals, queries, and child workflows for durable waiting and bounded parallel work.
tags: [distributed-systems]
date: 2026-11-05
---

Temporal coordination lets workflows receive messages and start other workflows without keeping one process alive. Use messages for outside decisions and child workflows for work with its own lifecycle.

## Signals vs queries

A signal changes a running workflow's state. A query reads its state without changing it. Neither requires putting an HTTP server inside the workflow.

| Message | Changes state? | Returns a handler result? | Added to history? |
|---|---|---|---|
| Signal | Yes | No | Yes |
| Query | No | Yes | No |
| Update | Yes | Yes | Accepted updates are recorded |

A signal call returns when the service accepts it, not when the handler finishes. A query needs a worker to answer; it is not just a database read. Query handlers cannot schedule activities. An update fits when the caller needs confirmation from workflow logic, not only acceptance by the service ([message passing](https://docs.temporal.io/develop/python/message-passing)).

An approval gate can store a pending action, wait for a signal, and resume when the decision arrives. A query can report what is pending. Use a durable workflow wait condition rather than keeping an activity polling for a person's answer.

## Child workflows and fan-out

A child workflow is a separate workflow started by a parent in the same namespace. It has its own event history. Choose one when a sub-job needs its own durable state or when a large problem needs separate histories. Do not create children merely to organize functions ([child workflows](https://docs.temporal.io/child-workflows)).

```mermaid
flowchart TD
  P[Parent workflow] --> A[Start child A]
  P --> B[Start child B]
  P --> C[Start child C]
  A --> J[Collect results]
  B --> J
  C --> J
  J --> F[Finish or handle failures]
```

For parallel fan-out, start independent children before waiting for their results. Waiting for each child to finish before starting the next makes the work serial. The same pattern works with activities when each branch is just an external operation.

Bound the number of active branches. A parent still records child lifecycle events, so children do not make its history unlimited. Temporal recommends starting with activities until separate child workflows have a clear purpose.

## Parent closure and handler races

The parent must wait until a child actually starts before relying on it to exist. Decide what should happen if the parent closes: terminate, request cancellation, or abandon the child. Abandon means the child can continue independently; it does not copy child state into a new parent run ([child lifecycle](https://docs.temporal.io/child-workflows)).

Signal and update handlers may interleave with the main workflow at await points. Keep simple handlers synchronous where possible. If an async handler changes several related fields around an await, protect that change with a workflow-safe lock. Wait for handlers to finish before completing or continuing the workflow ([handler concurrency](https://docs.temporal.io/develop/python/message-passing)).

> [!important]
> Signal acceptance is not action completion. Expose a separate state or result when that distinction matters.

Related: [[temporal-workflows|Temporal Workflows]], [[temporal-activities|Temporal Activities]], [[temporal-agent-workflows|Temporal Agent Workflows]], [[queues-and-workflows|Queues and Workflow Engines]].

## Sources
- [Workflow message passing](https://docs.temporal.io/develop/python/message-passing)
- [Child workflows](https://docs.temporal.io/child-workflows)
