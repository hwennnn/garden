---
title: Agent Run API
description: A versioned asynchronous API for agent runs, with idempotent creation, a stable public state projection, resumable event cursors, and a stable error envelope.
tags: [ai-infra]
date: 2026-10-26
---

An agent run API lets clients start agent work and follow it without holding a connection open. It has two resources. An **Agent** is a reusable setup: model policy, [[harness-adapters|harness adapter]], tools and limits. A **Run** is one saved request to execute a fixed version of that Agent. A step inside a Run may be tried several times, but a retry never creates a second Run.

## Creating a run

Creating a run returns right away, before any work is done. The caller sends an idempotency key, and the server saves the key and the Run together in one step:

```http
POST /v1/runs
Idempotency-Key: tenant-42/deploy-fix/0192

202 Accepted
{"name":"runs/run_7f4","state":"PENDING","event_cursor":"0"}
```

A retry with the same key and the same request body returns the same Run. A different body under the same key is a conflict ([[idempotency|Idempotency]]).

## Public state projection

Internally a run has a detailed lifecycle ([[durable-runs|Durable Runs]]), and that stays the source of truth. The API shows clients a smaller set of states that won't change when the internals do:

| Internal phase | Public state | Client may |
|---|---|---|
| Pending | PENDING with admission condition | Watch or cancel |
| Queued or Running | ACTIVE with reason and cursor; a recovery back to Queued stays ACTIVE | Watch, stream, cancel |
| Waiting | WAITING with input schema and deadline | Submit input or resume |
| Cancelling | ACTIVE with cancel_requested=true | Repeat cancel, keep watching |

Asking to cancel doesn't mean the run has stopped. A tool call already in flight may still land, so it needs to be checked and reconciled.

## Endpoints

- `GET /v1/runs/{id}/events?after=42` streams events after a cursor. A retention gap returns an explicit cursor-expired error.
- `POST /v1/runs/{id}:input` needs an idempotency key plus the expected Run version, and rejects stale or wrong-schema input.
- `POST /v1/runs/{id}:resume` continues from a named compatible checkpoint; recovery may add an attempt but never erases history.
- `POST /v1/runs/{id}:cancel` is idempotent; terminal Runs are unchanged.

An **event cursor** points at the last event the client has safely seen. Each event in a Run has a sequence number that only goes up, whatever the transport (SSE, WebSocket, gRPC or polling). Delivery can be at least once, so consumers deduplicate by `(run_id, sequence)`.

## Errors and versioning

Use one error shape everywhere: `code` for programs, `message` for people, `request_id` for support, `retryable`, and typed `details`. Within `/v1`, only add things: clients ignore unknown fields, enums need an unknown fallback, and a new major version is only for changes that break meaning.

> [!important]
> A cursor puts events in order. It doesn't stop a consumer from seeing the same event twice.

Related: [[usage-metering|Usage Metering]], [[rest-apis|REST APIs]].

## Sources

- [AIP-151: Long-running operations](https://google.aip.dev/151)
- [AIP-155: Request identification](https://google.aip.dev/155)
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110)
