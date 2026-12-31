---
title: Long-Lived Agent Architecture
description: Durable mailboxes, delivery loops, crash states, item-task-dispatch worker coordination, reconciliation loops, and how distributed-systems patterns map to long-lived agents.
tags: [ai-infra, agents, distributed-systems]
date: 2027-01-01
---

A long-lived chat or operations agent does not run an infinite `while (true)` loop in memory. It behaves like a **durable actor with a mailbox**: wake on an event, build context, run a turn, persist state, and go back to sleep ([Glassbox: How a bot like Orca's is built](https://glassbox.hwendev.com/docs/how/long-lived-bot), which documents patterns inferred from reading one MIT-licensed revision, `fe255ac`, of the Orca runtime).

## Durable mailbox and delivery loop

User messages, worker completion reports, timers, and webhook events all land in a durable mailbox table before any model call begins:

```sql
CREATE TABLE mailbox (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL
);
```

A per-chat delivery loop runs four steps: `claim_pending -> build_context -> run_turn -> acknowledge`. Three design choices govern the loop:

- **Should this event wake the model at all?** Routine heartbeats or no-op status updates should be filtered or recorded in code without spending a model turn.
- **Interrupt vs wait:** A user's "stop" message interrupts or jumps priority ahead of background reports; normal events serialize per `chat_id` so two turns do not race on the same session.
- **Batch worker reports:** If 20 background workers finish within 2 seconds, claim and coalesce their reports into a single model turn instead of triggering 20 back-to-back LLM calls.

## Delivery states after a crash

When a process crashes mid-turn—after sending an API request or executing a shell command, before recording the outcome—the runtime faces the same uncertain-outcome problem as payment gateways (see [[durable-runs|Durable Runs]]). Track four explicit delivery states:

| State | Meaning | Recovery action |
|---|---|---|
| `pending` | Call started, no result persisted yet | Transition to `unknown` on crash recovery |
| `accepted` | Confirmed completed by downstream system | Safe to advance |
| `rejected` | Explicit error proving no side effect occurred | Safe to retry or handle |
| `unknown` | Process crashed before confirmation | Inspect environment or reconcile before retrying |

Never automatically treat an unresolved `pending` call as `rejected`. For arbitrary shell tools, recovery may require inspecting the filesystem or remote API to learn whether the side effect already happened.

## Items, tasks, dispatches, and reconciliation

To keep the main chat responsive, a coordinator delegates slow work to isolated workers—each with its own context window, execution journal, working directory, tool permissions, lease, and budget. Separating three objects lets you retry execution without losing the user's goal:

```mermaid
flowchart LR
    I[Item: desired outcome] --> T[Task: concrete unit of work]
    T --> D1[Dispatch 1: timed out]
    T --> D2[Dispatch 2: active worker]
    R[Reconciliation loop] -.->|0 active workers, 0 wakeups| I
```

- **Item:** the durable objective ("Upgrade database driver and verify tests").
- **Task:** one concrete piece of work toward that item.
- **Dispatch:** one execution attempt by a specific worker.

When a worker reports back, verify five things before accepting the result: the task exists, the report came from the expected worker, it matches the *current* dispatch, it has not already been processed, and the task was not cancelled or superseded. That stops a late failure from Dispatch 1 from overwriting a newer success from Dispatch 2.

Finally, run a **reconciliation loop**—like a Kubernetes controller—that periodically queries for abandoned work: any item marked `in_progress` with **0 active workers** and **0 scheduled wakeups**. When it finds one, it enqueues a wakeup event in the mailbox so the coordinator resumes. The model never has to "remember" its promises across days or restarts.

## Distributed systems to agent runtime mapping

Most hard problems in long-lived agents are classic distributed-systems problems under new names. A minimal production stack often needs only Postgres (tables for `sessions`, `messages`, `events`, `checkpoints`, `context_receipts`, `memories`, `items`, `tasks`, `dispatches`, `approvals`, `wakeups`, `budgets`), a worker pool with sandboxes, and object storage—adding Kafka, Redis, or vector databases only when scale demands it.

| Distributed systems pattern | Agent runtime equivalent |
|---|---|
| Event sourcing | Execution journal |
| Materialized view | Constructed prompt context |
| Cache invalidation | [[context-receipts-and-stable-prefixes|Context receipt]] invalidation on compaction |
| Fencing tokens | Context and worker dispatch generations |
| Actor model | Chat agent + durable mailbox |
| Transactional outbox | Reliable worker completion notifications |
| Optimistic concurrency | Version-checked [[agent-memory-architecture|memory consolidation]] |
| Reconciliation loop | Abandoned task detection |
| Saga | Multi-step compensation and recovery |
| Checkpointing | [[durable-runs|Durable execution]] |

> [!important]
> Do not rely on the model's context window to track durability, retries, or background promises. Put mailboxes, dispatch verification, crash states, and reconciliation loops in deterministic database state.

Related: [[always-on-agents|Always-On Agents]], [[persistent-agents|Persistent Agents]], [[durable-runs|Durable Runs]], [[context-receipts-and-stable-prefixes|Context Receipts and Stable Prefixes]].

## Sources

- [How a bot like Orca's is built (Glassbox)](https://glassbox.hwendev.com/docs/how/long-lived-bot)
