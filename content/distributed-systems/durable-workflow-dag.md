---
title: Durable Workflow DAG
description: Persisting tasks, dependency slots, and counters behind one serialization point lets a workflow graph survive crashes and run each task once.
tags: [distributed-systems]
date: 2026-10-26
---

A durable workflow **DAG** (directed acyclic graph) is a set of tasks with "run after" edges, stored in a database so the work survives a crash. The list of tasks ready to run lives in tables, never in an in-memory queue that dies with the process.

Take a diamond: A runs first, B and C run after A, and D waits for both.

```mermaid
flowchart LR
  A --> B
  A --> C
  B --> D
  C --> D
```

## Slots and sealing

A **dependency slot** is one "wait for this task" entry. In the diamond, D has two slots: one for B and one for C. Each slot closes when its task finishes.

Slots can be added while the graph is still growing, so you also need a way to say "no more slots for this task". Call that closing registration.

**Sealing** moves a task to READY. It happens once, and only when registration is closed and every slot is closed.

```text
D slots: {from_B: OPEN, from_C: OPEN}; registration_open=true
B finishes: close from_B; D stays BLOCKED
C finishes: close from_C; D stays BLOCKED
owner closes registration; all slots closed -> seal D -> READY once
```

Before adding an edge u→v, check that v can't already reach u. Otherwise the new edge would make a cycle and the tasks would wait on each other forever.

## One lock for every change

Every change to the graph locks the same workflow row, or does a compare-and-swap on its version. That covers creating tasks, adding or closing slots, sealing, finishing, cancelling and recovery.

Races then resolve cleanly. If a finish and a cancel arrive together, whichever locks first wins, and the other sees the result.

Keep per-state task counters and update them inside the same transactions. Then this should always hold:

$$
\text{total} = \text{blocked} + \text{ready} + \text{running} + \text{succeeded} + \text{failed} + \text{cancelled}
$$

The workflow is complete only when terminal tasks equal the total, registration is closed, and no slot is open. An empty ready set alone does not mean done, because a running task may still discover new children.

## Attempts and recovery

Each run of a task gets a unique attempt token and a [[leases-and-fencing|fenced lease]]. A recovery scan finds attempts whose lease expired and, under the same lock, retries them or marks them failed.

When a task combines its children's outputs, store each output under its slot and combine them in a fixed order. Record the version of the combining code too. Then a replay gives the same answer.

| Transition | Rule | Watch out for |
|---|---|---|
| Register edge | Cycle-check and create an open slot in one transaction | Racing the registration close |
| Seal task | Require closed registration and zero open slots | Check-then-enqueue gaps |
| Lease attempt | Grant expiring fenced authority | Late worker after reassignment |
| Finish | Commit result, slots, counters, frontier together | Partial multi-record updates |

> [!important]
> Rebuild the frontier (the set of ready tasks) from persisted task and slot state. Anything held only in memory is gone after the crash you are designing for.

Related: [[transactional-outbox|Transactional Outbox]], [[durable-runs|Durable Runs]].
