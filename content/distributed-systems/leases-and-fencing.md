---
title: Leases and Fencing
description: A lease grants authority until an expiry; a fencing token makes the resource reject a holder whose lease already ran out.
tags: [distributed-systems]
date: 2026-10-26
---

A **lease** lets one worker own a piece of work until a set expiry time. A **fencing token** is a number that goes up every time ownership changes hands. The thing being written (a database, a file store) remembers the highest token it has seen and rejects anything lower.

Leases keep work moving: if a worker dies, its lease runs out and someone else takes over. Fencing keeps work safe: a worker that only paused can't come back and write over the new owner.

```mermaid
sequenceDiagram
  participant W1 as worker W1
  participant W2 as worker W2
  participant DB as storage
  W1->>W1: holds fence 41, pauses past lease
  W2->>DB: write with fence 42
  DB-->>W2: accepted (max = 42)
  W1->>DB: resumes, write with fence 41
  DB-->>W1: rejected (41 < 42)
```

## Why a lease alone is not enough

A process can stop for a while without knowing it: a garbage-collection pause, or a page fault that waits for the disk. When it wakes up, it still thinks it holds the lease, because nothing inside it noticed the time go by. A write can also sit delayed in the network and arrive after the lease is gone.

Checking the expiry right before writing doesn't fix this, because the pause can land between the check and the write. So the worker can't protect itself. Only the resource can stop the late write, and only if every write carries the token and the resource checks it.

## Using database time

Measure expiry with the database clock, not the worker's, since worker clocks drift. Each assignment gets an **attempt token**. Finishing and renewing both only succeed if the token still matches and the lease hasn't expired:

```sql
UPDATE tasks SET state='SUCCEEDED', result=:result
WHERE task_id=:id AND state='RUNNING' AND attempt_token=:token
  AND lease_until > CURRENT_TIMESTAMP;
```

- **Expiry is instant.** Once database time passes `lease_until`, finish and renew both update zero rows. No cleanup job has to run first.
- **Reassignment is one update.** It checks that the lease expired, sets a new attempt token, bumps the fence, and sets a new expiry.
- **Races are safe.** If renew and finish race, either order works: a renewal can't bring back a task that already finished, because it also checks `state='RUNNING'`.

| Mechanism | Gives | Fails when |
|---|---|---|
| Lease only | Work moves on after a crash | A paused holder resumes and writes |
| Lease + attempt token | Stale completions rejected in the task table | An external sink does not check |
| Lease + fencing token at the sink | Late writes rejected everywhere | Any sink skips the check |

> [!important]
> An expired worker must be fenced at the resource it writes, not merely timed out by the coordinator.

Related: [[durable-workflow-dag|Durable Workflow DAG]], [[raft|Raft]], [[durable-runs|Durable Runs]].

## Sources

- [In Search of an Understandable Consensus Algorithm (Raft)](https://raft.github.io/raft.pdf)
- [How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)
