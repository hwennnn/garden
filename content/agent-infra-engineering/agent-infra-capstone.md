---
title: "Capstone: Trace to Eval Pipeline"
description: One project that joins the whole path, taking OTLP traces into ClickHouse, scoring them with Temporal workflows, and serving results through an API.
tags: [agent-infra-engineering]
date: 2026-10-28
---

This practice project is a small trace and eval platform that runs on a laptop with containers. Each stage maps to one page of the track. Each one ends with a number you measured or a failure you caused on purpose.

```mermaid
flowchart LR
  A[load generator: fake agent runs] -->|OTLP| I[ingest service]
  I --> CH[(ClickHouse)]
  PG[(Postgres: projects, rubrics)] -->|Debezium + Kafka| CH
  CH -->|finished traces| Q[RabbitMQ]
  Q --> W[Temporal: scoring workflow]
  W --> M[mock or real model API]
  W --> CH
  CH --> API[query API + MCP server]
```

## Stages

1. **Ingest.** An OTLP/HTTP receiver for protobuf and JSON with a bounded buffer that returns `429` when full. Raise the load until it breaks and record that span rate ([[otel-trace-ingestion|OpenTelemetry Trace Ingestion]]).
2. **Store.** Span, payload, and score tables with a tested `ORDER BY` and TTL ([[clickhouse-trace-schema|ClickHouse Schema for Traces]], [[span-data-models|Data Models for Spans and Judges]]).
3. **Sync.** Projects and rubrics flow from Postgres by CDC, with one incremental backfill ([[postgres-to-clickhouse-cdc|Postgres to ClickHouse CDC]]).
4. **Score.** Finished traces go on a queue; a Temporal workflow fans out grader activities with per-tenant fairness and a token budget ([[queues-and-workflows|Queues and Workflow Engines]], [[multi-tenant-fair-scheduling|Multi-tenant Fair Scheduling]], [[llm-calls-at-scale|Near-real-time LLM Scoring]]).
5. **Serve.** A cursor-paged query API and a two-tool MCP server ([[api-surface-design|API Surface Design]]).
6. **Learn.** A daily job that clusters the worst-scored runs into a report ([[learning-loops|Learning Loops]]).

## Failure drills

- Kill the ingest service mid-load: how many spans were lost, and how many duplicated?
- Kill a Temporal worker mid-fan-out: is any trace scored twice?
- Make the model API return `429` for a minute: does scoring catch up without a storm of retries?
- Send 100x traffic from one tenant: what happens to the others' scoring delay?
- Page through traces while inserting: any repeats or gaps?

> [!important]
> Write each drill as a short runbook: action, expected result, what actually happened, and the fix.

## Sources

- [OTLP specification](https://opentelemetry.io/docs/specs/otlp/)
- [ClickHouse docs](https://clickhouse.com/docs)
- [Temporal docs](https://docs.temporal.io/)
- [Debezium docs](https://debezium.io/documentation/)
