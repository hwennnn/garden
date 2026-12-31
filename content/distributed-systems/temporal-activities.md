---
title: Temporal Activities
description: Timeouts, retries, and heartbeats for external work, including async heartbeat starvation.
tags: [distributed-systems]
date: 2026-11-05
---

A Temporal activity is a function that performs an external operation for a workflow. It can fail and run again, so its retry behavior belongs in the design.

## Timeouts vs retries

A timeout defines when waiting ends. A retry policy defines what happens after a retryable failure. They solve different problems.

| Setting | Time it bounds |
|---|---|
| Schedule-To-Start | Waiting in a task queue for a worker |
| Start-To-Close | One activity attempt after a worker starts it |
| Schedule-To-Close | The whole activity, including queueing, retries, and backoff |
| Heartbeat | Silence between progress reports |

Set Start-To-Close for a realistic single attempt. Add Schedule-To-Close to bound total retry time. Schedule-To-Start is non-retryable: putting the task back into the same queue would not fix the wait ([failure detection](https://docs.temporal.io/encyclopedia/detecting-activity-failures)).

Activities retry by default, with exponential backoff and unlimited attempts unless another limit ends them. Workflow executions do not have a retry policy by default. Mark permanent failures, such as unusable input, non-retryable instead of waiting for unchanged input to succeed ([retry policies](https://docs.temporal.io/encyclopedia/retry-policies)).

## Heartbeats and checkpoints

A heartbeat tells the service that an activity is still making progress. It may carry a checkpoint, such as the last completed file. The next attempt can read the last delivered details and resume from there.

```mermaid
flowchart TD
  A[Start attempt] --> W[Process a chunk]
  W --> H[Heartbeat with progress]
  H --> W
  H -->|worker lost and timeout expires| R[Retry attempt]
  R --> C[Read last delivered checkpoint]
  C --> W
```

The SDK may throttle outgoing heartbeats. Calling the heartbeat function does not mean each call immediately reaches the service. Choose a reporting interval comfortably below the configured timeout, and allow for scheduling delays. Activities receive cancellation through heartbeats too ([heartbeat behavior](https://docs.temporal.io/encyclopedia/detecting-activity-failures)).

## Nested async work and missing heartbeats

### Work continues, but the attempt times out
**Symptom:** A long activity still processes data, but Temporal reports a heartbeat timeout and may retry it.

**Cause:** The activity starts nested async work and stops reporting progress while waiting for it. Inner coroutines do not automatically heartbeat for the enclosing activity. Even genuinely nonblocking I/O can exceed the heartbeat timeout if nothing reports progress.

**Fix:** Give the enclosing activity an explicit heartbeat strategy for long waits. Split work into smaller activities, or keep a heartbeat task alive alongside the awaited work. Tie that task's lifetime to the activity and stop it during cleanup. Heartbeat details should describe recoverable progress, not claim that unfinished work is complete.

### The heartbeat task cannot run
**Symptom:** Several activities lose heartbeats together, or the worker becomes unresponsive.

**Cause:** A nested helper runs blocking I/O or CPU-heavy code on the Python activity event loop. Async activities share that loop with worker communication. Merely declaring a helper `async` does not make its internals nonblocking.

**Fix:** Use async-safe libraries for I/O. Move blocking calls into synchronous activities or an executor. A heartbeat coroutine on the same blocked loop cannot rescue it ([sync vs async activities](https://docs.temporal.io/develop/python/python-sdk-sync-vs-async)).

## Side effects after timeout

A server-side timeout does not prove that outside work stopped. A request may already have changed the destination before its response vanished. Design activity operations to be [[idempotency|idempotent]], and reconcile unknown outcomes rather than blindly issuing a new operation ([activity design](https://docs.temporal.io/activities)).

> [!important]
> Nested async work is not itself the bug. Missing progress reports or a blocked event loop cause heartbeat failure.

Related: [[temporal-workflows|Temporal Workflows]], [[temporal-coordination|Temporal Coordination]], [[durable-runs|Durable Runs]].

## Sources
- [Activity failure detection and heartbeats](https://docs.temporal.io/encyclopedia/detecting-activity-failures)
- [Retry policies](https://docs.temporal.io/encyclopedia/retry-policies)
- [Python synchronous vs asynchronous activities](https://docs.temporal.io/develop/python/python-sdk-sync-vs-async)
- [Activity design](https://docs.temporal.io/activities)
