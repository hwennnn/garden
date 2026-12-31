---
title: Data Models for Spans and Judges
description: Concrete table shapes for spans, conversations, tool calls, and judge outputs, and the keys that let them join, dedup, and change over time.
tags: [agent-infra-engineering, databases]
date: 2026-10-28
---

A data model is the set of tables, keys, and rules that say what each row means. For agent traces, four kinds of record carry almost everything: spans, conversations, tool calls, and judge outputs. Getting their keys right decides whether joins are cheap and whether re-ingesting or re-scoring is safe.

```mermaid
erDiagram
  CONVERSATION ||--o{ TRACE : contains
  TRACE ||--o{ SPAN : has
  SPAN ||--o| TOOL_CALL : "may be"
  SPAN ||--o{ JUDGMENT : "scored by"
  TRACE ||--o{ JUDGMENT : "scored by"
```

## Spans

One row per span, keyed by `(project_id, trace_id, span_id)`. Common columns: `parent_span_id`, `kind` (agent, model, tool), `name`, start and end time, status, token counts, and a map of extra attributes. Large inputs and outputs go in a separate payload table keyed the same way, so list and chart queries never read them ([[clickhouse-trace-schema|ClickHouse Schema for Traces]]).

## Conversations

A conversation (or session) groups several traces from one user thread. Store `conversation_id` on every trace, following `gen_ai.conversation.id`, rather than a separate list of trace IDs that has to be kept in sync. A small conversation table holds only what is per thread: title, tenant, first and last seen.

## Tool calls

A tool call is a span with extra fields: tool name, `tool_call_id`, arguments, result, and error. Keep arguments as text or JSON as they were sent; a parsed copy in typed columns can be added for the few tools people filter on. A retry is a new span with a link to the attempt it retried, so you can count attempts per call.

## Judge outputs

A judgment is one score from one grader on one target. Key it by `(target_id, grader_id, grader_version, rubric_version)` and never update it in place. A new grader version writes new rows, so old and new can be compared.

| Column | Why |
|---|---|
| `target_type`, `target_id` | a trace or a single span |
| `grader_id`, `grader_version` | which grader, which prompt |
| `rubric_version` | which criteria |
| `score`, `label`, `reasoning` | the result |
| `model`, `cost`, `latency_ms` | to audit the grader itself |
| `created_at` | ordering and dedup version |

## Rules that keep it sane

- IDs come from the client (OTLP trace and span IDs) so retries produce the same key ([[clickhouse-query-correctness|Correct Queries over MergeTree]]).
- Rows are immutable; changes are new rows with a higher version.
- Every table carries `project_id` first, which serves both tenancy and the sort key.

> [!important]
> Decide the key of each table by asking "what makes two rows the same thing?" Dedup, joins, and pagination all depend on that answer.

## Projects

- Write the spans, payloads, conversations, tool calls, and judgments tables as ClickHouse DDL, then load one synthetic agent run. Write one query that shows each tool call with its retries and latest score.

## Sources

- [OpenTelemetry trace data model](https://opentelemetry.io/docs/specs/otel/trace/api/)
- [GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai)
- [Span links](https://opentelemetry.io/docs/concepts/signals/traces/#span-links)
