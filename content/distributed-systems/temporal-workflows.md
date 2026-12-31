---
title: Temporal Workflows
description: Deterministic orchestration that rebuilds progress from event history instead of trusting worker memory.
tags: [distributed-systems]
date: 2026-11-05
---

A Temporal workflow is code whose progress survives worker restarts through a saved event history. It coordinates steps; [[temporal-activities|activities]] perform work outside the workflow.

## Workflows vs activities

Think of a workflow as the instructions for a job, and activities as its outside actions. A document-processing workflow might fetch a file, extract text, then save a result. Each external operation belongs in an activity.

| Workflow | Activity |
|---|---|
| Chooses the next step | Performs an external operation |
| Must follow deterministic rules | May use network calls and ordinary libraries |
| Rebuilds state through replay | May run again after failure |
| Uses workflow timers and message handlers | Uses timeouts, retries, and optional heartbeats |

A workflow execution and a workflow task are different. The execution is the whole job. A workflow task lets a worker advance its orchestration code until it needs to wait ([workflow definition](https://docs.temporal.io/workflow-definition)).

## Replay and determinism

The service records events such as activity scheduling and completion. When another worker needs the workflow, it reruns the workflow code against that history. Completed activity results come from history, rather than repeating those completed external calls.

```mermaid
flowchart TD
  H[Saved event history] --> R[Replay workflow code]
  R --> C[Match commands against history]
  C --> S[Restore workflow state]
  S --> N[Schedule next work or wait]
  N --> H
```

Deterministic means producing compatible workflow commands in the same sequence for the recorded history. It does not mean an LLM must return identical text. Put LLM calls, database queries, and HTTP requests in activities so their recorded results can drive replay.

Use the SDK's workflow-safe time and randomness APIs. Ordinary clock reads or random branching can change the command sequence. Reordering an activity and a timer in code can also break an execution already using the old order. Use a workflow versioning strategy when changing running code ([deterministic constraints](https://docs.temporal.io/workflow-definition#deterministic-constraints)).

## Sticky execution

Sticky execution routes later workflow tasks toward the worker that already caches the workflow's state. This avoids rebuilding it from the full history on every task.

The cache is an optimization, not the durable record. If the worker cannot start a sticky task in time, the service returns that task to the normal queue. Another worker can reconstruct state through replay. Stickiness applies to workflow tasks, not activities ([sticky execution](https://docs.temporal.io/sticky-execution)).

## Payloads and growing history

Arguments, results, and messages add bytes to history. Do not pass a whole transcript or large file through every step. Store large content externally and pass small references with enough information to retrieve the intended version.

Temporal Cloud documents a 2 MB payload limit per request and a 4 MB event-history transaction limit. Event history has limits too: 51,200 events or 50 MB. These are ceilings, not good operating targets ([system limits](https://docs.temporal.io/cloud/limits)).

> [!important]
> Replay rebuilds orchestration state. It does not make a retried external action happen only once.

Continue with [[temporal-activities|Temporal Activities]], [[temporal-coordination|Temporal Coordination]], and [[temporal-agent-workflows|Temporal Agent Workflows]]. [[durable-workflow-dag|Durable Workflow DAG]] explains a database-backed alternative. [[context-compaction-and-retrieval|Context Compaction and Retrieval]] ties checkpoints to compacting an agent's context.

## Sources
- [Workflow definition and determinism](https://docs.temporal.io/workflow-definition)
- [Activities](https://docs.temporal.io/activities)
- [Sticky execution](https://docs.temporal.io/sticky-execution)
- [System limits](https://docs.temporal.io/cloud/limits)
