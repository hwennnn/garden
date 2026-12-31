---
title: Async Jobs
description: An API that accepts long work with 202, runs it at least once under leases, and makes duplicates harmless through idempotent transitions and deterministic results.
tags: [system-design]
date: 2026-10-26
---

An **async job API** accepts work that takes longer than a request should, returns `202 Accepted` with a job ID, and lets the client poll a durable status.

```http
POST /v1/analyses            (Idempotency-Key: ...)
202 Accepted  {"job_id":"j42"}
GET /v1/analyses/j42
200 OK  {"job_id":"j42","status":"running","progress":{"stage":"parse"}}
POST /v1/analyses/j42/cancel
202 Accepted
```

Why bother? A request that runs for minutes ties up a connection and dies with any timeout or retry. Handing back a job ID right away lets the client disconnect and check in later.

| Code | When |
|---|---|
| `202` | The job was accepted (or the same key was sent again with the same payload) |
| `409` | The idempotency key was reused with a different payload |
| `429` | The system is full; `Retry-After` says when to try again |
| `404` | The job doesn't exist, or the caller isn't allowed to see it |
| `410` | The job finished, but its stored result has expired |

Cancel is a request, not a command. A job that already finished stays finished.

## Records and flow

Three tables keep the job safe to retry. The last column is the rule the database enforces.

| Record | Key fields | Invariant |
|---|---|---|
| Job | tenant, revision, request hash, state, attempt, lease expiry, result pointer | Unique tenant + idempotency key |
| Result | schema version, object URI, checksum, size, expiry | One committed result per completed job |
| Attempt | attempt number, worker, start/end, outcome | Unique job + attempt |

1. In one transaction, insert the job (or return the existing one for the key) plus an [[transactional-outbox|outbox]] row. Enqueue only after commit.
2. A worker claims a time-limited [[leases-and-fencing|lease]] with a compare-and-set from queued to running.
3. It writes a checksummed result to object storage under a deterministic key, then atomically marks the job complete with the pointer.
4. Reads authenticate first and never reveal another tenant's job.

## Capacity

At 10 jobs/second and five minutes (300 s) per job, you need about 10 × 300 = 3,000 jobs running at once ([[littles-law-and-slos|Little's Law]]). That changes the design: admit by tenant quota, queue durably, expose queue delay, and autoscale on oldest-job age rather than raw depth.

| Stress | Control |
|---|---|
| Duplicate submit or delivery | Key uniqueness; transitions guarded by state and lease |
| Worker dies mid-job | Retry only after lease expiry; bounded attempts |
| Result written, state not updated | Deterministic object key; reconciler finds orphans |
| Poison input | Retry only transient errors; dead-letter after the cap |
| Stale poll | Monotonic state version; clients ignore lower versions |

> [!important]
> At-least-once execution with idempotent transitions is simpler and more recoverable than pretending a queue runs work exactly once.

Related: [[idempotency|Idempotency]], [[durable-workflow-dag|Durable Workflow DAG]].

## Sources

- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110)
