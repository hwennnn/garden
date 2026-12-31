---
title: Durable Runs
tags: [ai-infra]
date: 2026-12-24
aliases: [durable run]
description: "A durable run is a saved state machine that survives crashes, using intent logs, leases, fencing and reconciliation when a tool's outcome is unknown."
---

A **durable run** is one piece of agent work saved in a database as a **state machine** (a fixed set of stages such as Queued, Running, Waiting, and Succeeded) with its own unique ID. The client watches it, and a **worker** (a background server process) runs part of it for a while, but neither one owns it. If the network drops, the worker crashes, or a deploy restarts the server, another worker picks up right where the last one left off.

**Concrete example.** Imagine an agent processing 20 invoices. Without durability, a server crash after invoice 11 loses all progress—or restarts from invoice 1 and double-charges customers. With a durable run, the worker saves its state after each invoice and records an intent before calling the billing API, so a restarted worker checks invoice 11's status and resumes cleanly at invoice 12.

For an engine-backed version, see [[temporal-agent-workflows|Temporal Agent Workflows]]. It keeps the loop in a durable workflow and external calls in retryable activities.

## The lifecycle

Save the run first, then put its id on a queue. A run moves through a fixed set of states:

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Queued
  Queued --> Running
  Running --> Waiting
  Waiting --> Queued
  Running --> Queued: worker lost
  Running --> Succeeded
  Running --> Failed
  Running --> Cancelled
  Running --> Expired
```

Four building blocks keep the state honest:

- **Checkpoint:** a snapshot of run state that a fresh worker can resume from.
- **Operation log:** an append-only record of every intended and completed tool call.
- **Lease:** temporary ownership of the run by one worker. A **heartbeat** renews it.
- **Fencing token:** a number that goes up every time the lease changes hands. Every important write carries it, and writes with an old number are rejected ([[leases-and-fencing|Leases and Fencing]]).

## Treat each run like a transaction

Short runs can live in memory. Multi-hour runs fail in the same ways databases do: a process dies mid-tool-call, two workers resume the same session, or context compaction drops an error the agent still needs.

Separate four stores instead of keeping everything in one chat log: the **session tree** (conversation turns), **run state** (current goal, step count, budget), **lanes** (parallel work queues and their active positions), and the **operation log** (intent and outcome per tool call). Write an intent record before running a tool, and write the result record after it finishes ([Pi harness design notes](https://x.com/MaxForAI/status/2091056022551187579)).

When a tool returns huge output, spill the full payload to disk and leave only a short excerpt plus file path and offset in context so every byte stays recoverable across crashes (see [[context-compaction-and-retrieval|Context Compaction and Retrieval]] for the prune-and-spill benchmarks).

Never let two processes append to the same session file without a lock or lease. In append-only JSONL trees with `id` and `parentId`, two concurrent resumes both append from the old tip and silently fork history, leaving whichever process wrote last as the new leaf ([concurrent session resume case study](https://x.com/htt_keyboarder/status/2111656199657848922); [[concurrent-session-writes|Concurrent Session Writes]]).

## When a tool call times out

A timeout does not prove the action failed. It may have succeeded, with only the response lost. Either record the result, or record "outcome unknown" and **reconcile** by reading the real state from the destination system.

An [[Idempotency|idempotency key]] gives one intended action a stable id, so a repeat returns or reconciles the same outcome instead of running twice:

| Step | What happens |
|---|---|
| 1 | Worker A writes tool intent to the operation log under generation 7 |
| 2 | The request leaves, and Worker A dies before the response comes back |
| 3 | The lease expires. Worker B takes generation 8 and restores the last checkpoint |
| 4 | Worker B sees the unfinished intent and reconciles against the destination using the operation id |
| 5 | Worker A's late write arrives and is rejected, because 7 is older than 8 |

Fencing stops a stale worker without trusting the network. It does not make the outside call transactional, so external actions still need their own key and reconciliation.

## Queues don't make it safe

At-least-once delivery works only when state changes are conditional and side effects are idempotent or reconcilable. A queue delivers messages. It does not own lifecycle, cancellation, or side-effect safety. If a duplicate message arrives for a finished run, the worker checks the terminal state and exits.

## Checking a tool call right before it runs

The model proposes a call, and your code decides. In order: parse it, resolve ids, check tenant and destination, check remaining [[agent-budgets|budget]], reserve the operation id, run it with [[agent-credential-brokering|short-lived scoped credentials]], and record the result or "unknown".

- Re-check permission right before execution. Arguments or outside state may have changed since the model proposed the call.
- Tie human approval to the exact arguments and operation id, not a mutable label.
- Keep execution inside an isolated [[sandbox-runtime-comparison|sandbox]] so a sandbox crash or compromise cannot corrupt durable run state.

> [!important]
> Write intent before a tool call and result after. If a worker crashes in the gap, the operation log tells the next worker to reconcile instead of guessing.

## Four separate stores

Long-running harnesses break when they blur four distinct kinds of data into one conversation log:

- **Context:** the small working set sent to the model for the current turn.
- **Memory:** durable knowledge reused across tasks, tagged with scope and provenance so stale facts can expire.
- **Task state:** where a specific job stands right now (step, owner, lease, pending approvals).
- **Event history:** the append-only operation log of what actually ran—writing an *intent* record before every tool call and a *result* record after, so crash recovery knows whether a tool started, finished, or died mid-flight.

Keeping the raw operation log separate from compacted conversation context lets you compress aggressively without losing crash recovery.

For how durable mailboxes, item/task/dispatch coordination, crash delivery states (`pending`/`accepted`/`rejected`/`unknown`), and reconciliation loops fit around long-lived chat agents, see [[long-lived-agent-architecture|Long-Lived Agent Architecture]].

## Sources

- [Pi harness design notes on transactional runs and prune-and-spill](https://x.com/MaxForAI/status/2091056022551187579)
- [Concurrent session resume without locks](https://x.com/htt_keyboarder/status/2111656199657848922)
- [Building Persistent Agents](https://www.langchain.com/blog/building-persistent-agents)
- [LoopX durable agent control plane](https://github.com/huangruiteng/loopx)
- [Harness, Memory, Loops and Graphs: The Architecture of Reliable AI Agents (@bubbubbdex)](https://x.com/bubbubbdex/status/2129596721445454323)
- [Pi dev notes on intent-before-execute operation logs and crash recovery (@MaxForAI)](https://x.com/MaxForAI/status/2091056022551187579)
