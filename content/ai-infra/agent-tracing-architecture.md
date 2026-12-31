---
title: Agent Tracing Architecture
description: "Event-sourced agent tracing: events vs spans vs traces, crash-visible start/finish events, execution journal vs trace, span SQL without double counting, and Postgres/ClickHouse/S3 storage."
tags: [ai-infra, observability, tracing]
date: 2027-01-01
---

When a multi-step agent fails halfway through a run—say, booking a flight where attempt 1 timed out and attempt 2 succeeded—logs alone cannot tell you which prompt, tool call, or retry caused the failure. An **agent tracing architecture** records what happened as an append-only stream of events, builds a queryable tree of spans from those events, and keeps recovery state strictly separate from analytics.

## Events, spans, and traces

Three concepts form the data model ([OpenTelemetry Traces](https://opentelemetry.io/docs/concepts/signals/traces/), [Glassbox: How a trace is made](https://glassbox.hwendev.com/docs/how/traces)):

- **Event:** an instant fact stamped with a timestamp (`tool.started`, `tool.finished`, `retry.scheduled`).
- **Span:** a timed operation with a `span_id`, a `parent_span_id`, a start time, and an end time—such as one LLM call, one tool invocation, or one retry attempt.
- **Trace:** the full tree of spans for one task (for example, a "Book flight" run whose root span contains step spans, model spans, browser navigation spans, and two retry attempts).

## Emit events first so crashes stay visible

If a worker buffers a span in memory and emits it only when the operation finishes, a hard crash (`OOMKill`, spot preemption, segfault) leaves **zero trace** of the exact call that killed the worker.

Instead, apply **event sourcing to observability**: emit `operation.started` the moment work begins and `operation.finished` (or `operation.failed`) when it ends. A started event with no matching finish event is itself a clear crash signal. The **span table** is then a **rebuildable materialized view** derived from the append-only event log—you can fix a parser bug or add a new derived column and rebuild spans from raw events.

```mermaid
flowchart LR
    W[Agent worker] -->|append on start and finish| E[(Event log)]
    W -->|durable checkpoints| J[(Postgres: execution journal)]
    E -->|trace processor| S[(ClickHouse: span table)]
    W -->|content-addressed payloads| B[(S3: prompts and blobs)]
```

## Execution journal vs trace

Keep **correctness** separate from **observability**:

- **Execution journal (Postgres):** stores checkpoints, tool idempotency keys, human approval state, and budget reservations (see [[durable-runs|Durable Runs]]). It is never sampled, and the runtime reads it to resume after a crash.
- **Trace (ClickHouse + S3):** stores spans and payloads for debugging, latency percentiles, and offline evals. It can be sampled or delayed without breaking execution.

Never build crash recovery or billing on top of sampled observability data.

## Span schema, SQL, and the double-counting gotcha

A practical span table aligns with [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-spans/) and includes `project_id`, `trace_id`, `span_id`, `parent_span_id`, `run_id`, `worker_id`, `step_number`, `operation` (`llm`, `tool`, `step`), `model`, `tool_name`, `started_at`, `ended_at`, `duration_ms`, `input_tokens`, `output_tokens`, `cached_tokens`, `cost_usd`, `status`, `error_type`, `input_blob_id`, and `output_blob_id`.

Use percentiles (`quantile(0.95)`) rather than `AVG` for latency, because tail stalls hide inside averages ([ClickHouse quantile](https://clickhouse.com/docs/reference/functions/aggregate-functions/quantile)):

```sql
-- Slowest tools by p95 latency and failure rate
SELECT tool_name,
       quantile(0.95)(duration_ms) AS p95_ms,
       countIf(status = 'error') / count() AS error_rate
FROM spans
WHERE operation = 'tool' AND started_at >= now() - INTERVAL 1 DAY
GROUP BY tool_name ORDER BY p95_ms DESC;
```

**Double-counting gotcha:** if a parent span (`run` or `step`) stores the rolled-up sum of its children's `cost_usd` or tokens, running `SELECT sum(cost_usd) FROM spans` counts every dollar twice. Either store `cost_usd` only on leaf spans (`operation IN ('llm', 'tool')`) or always filter to leaf operations when aggregating.

## Storage split and content-addressed blobs

SQLite works cleanly for a local single-node lab, as in Glassbox. At fleet scale—as a hypothetical worked example, 100,000 runs/day × 50 steps × 5 spans = 25 million spans/day—row-oriented databases choke on analytical filters and aggregations. Split storage by access pattern:

- **Postgres:** transactional execution state (checkpoints, approvals, idempotency, budgets).
- **ClickHouse:** columnar span metadata for fast `GROUP BY` and percentile queries (see [[agent-infra-engineering/clickhouse-trace-schema|ClickHouse Schema for Traces]]).
- **S3 (content-addressed blobs):** large payloads (prompts, screenshots, DOM snapshots, accessibility trees) stored by cryptographic hash.

An agent's prompt grows turn by turn, repeating the same system prompt, tool definitions, and earlier messages on every call. Hashing each message block (`sha256`) and storing only a list of block hashes per span deduplicates storage dramatically—independent of provider-side prompt caching. Pair blob storage with per-tenant encryption or key prefixes, PII redaction before write, and TTL retention policies.

> [!important]
> Emit start and finish events as facts happen, keep the execution journal completely separate from sampled traces, store metadata in columnar tables and large prompts as content-addressed blobs, and aggregate cost only over leaf spans.

Related: [[agent-trace-ingestion-sampling-and-debugging|Agent Trace Ingestion, Sampling, and Debugging]], [[llm-observability|LLM Observability]].

## Sources

- [How a trace is made (Glassbox)](https://glassbox.hwendev.com/docs/how/traces)
- [OpenTelemetry Traces Concepts](https://opentelemetry.io/docs/concepts/signals/traces/)
- [OpenTelemetry GenAI Span Semantic Conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-spans/)
- [ClickHouse quantile Aggregate Function](https://clickhouse.com/docs/reference/functions/aggregate-functions/quantile)
