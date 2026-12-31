---
title: Harness Adapters
description: How a platform runs several agent harnesses behind one interface, by checking what each one supports, using one event format, and testing them all the same way.
tags: [ai-infra]
date: 2026-10-26
---

A **harness adapter** wraps one [[agent-harness|agent harness]] so the platform can drive it through a single, common interface. That interface covers starting a run, sending input, receiving ordered events, setting up tools, permission decisions, resume, cancel, files and usage.

```mermaid
flowchart LR
  P[platform] --> I[common interface]
  I --> A1[adapter A] --> H1[harness A]
  I --> A2[adapter B] --> H2[harness B]
  I --> F[fake adapter for tests]
```

## Checking what an adapter supports

A **capability** is a named, versioned feature an adapter declares and the platform can test, such as "can resume a session" or "asks before running a tool". Before a run starts, the platform checks the names and version ranges, then keeps only what the adapter, the tenant's policy, the worker, the sandbox and the chosen tools all allow. The result is either a fixed set of capabilities or a rejection.

- Reject unknown names, free-form strings, backwards ranges, and ranges with no version in common.
- An adapter having a method doesn't mean it supports the feature. Only its declared, checked capabilities count.
- Never fake a missing safety feature. Reject the run, downgrade only if the caller's policy says so, or pick another adapter.

## One event format

Every event carries the same fields: `run_id`, `sequence`, `occurred_at`, `kind`, `adapter`, `schema_version`, `payload`, and how sensitive it is. If a harness sends an event type the platform doesn't know, keep it as an unread, namespaced payload. Billing and final state only ever depend on event types someone has reviewed.

## Testing every adapter the same way

A **fake adapter** emits scripted events and failures, always the same way. Every real adapter must pass the same tests: a run starts with the right id, sequence numbers only go up, unknown events are kept, permission denial works, output split across many events is handled, resume works after a disconnect, and cancel holds up when it races other events.

| Problem | How to contain it | What you give up |
|---|---|---|
| A harness adds a new event type | Keep the raw payload, don't crash | The feature waits for a reviewed mapping |
| Permission models differ | Refuse to run tools when the permission hook is missing | Fewer features, but safety is kept |
| Resume replays old output | Drop duplicate events by run id and sequence | Consumers still see at-least-once delivery |
| Interface shrinks to what all harnesses share | Allow namespaced extensions | Trade portability for features |

When comparing two harnesses on the same task, check that both met the task's requirements, not that their transcripts match. Different harnesses can take different routes to the same result.

> [!important]
> Don't assume two harnesses behave the same. Test it, and refuse what an adapter can't prove it supports.

Related: [[agent-run-api|Agent Run API]], [[evaluation|Evaluation]], [[llm-observability|LLM Observability]].

## Sources

- [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle)
- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai)
