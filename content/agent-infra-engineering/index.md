---
title: Agent Infra Engineering
description: An ordered learning path from durable workers and basic observability to the ingest, storage, workflow, and data skills behind trace and eval platforms for AI agents.
tags: [agent-infra-engineering, hub]
date: 2026-10-28
---

An agent observability platform takes in traces from agent runs, stores them so people can search and chart them, and runs evaluations over them. Under the hood it is a high-volume telemetry pipeline, a columnar database, and a set of durable background jobs. This track builds those skills in order.

Before you start, it helps to know background workers, [[leases-and-fencing|leases]], retry backoff, dead-letter queues, and the basics of metrics, logs, and traces ([[observability|Observability]]). Each step below adds one layer on top of that base.

```mermaid
flowchart TD
  A[Base: workers, leases, retries, DLQs, observability] --> B[Trace ingestion · step 1]
  B --> C[OLAP at large scale · step 2]
  C --> D[Data models · step 3]
  D --> E[Trajectories as data · step 4]
  C --> F[Queue and workflow pipelines · step 5]
  F --> G[CDC and backfills · step 6]
  F --> H[Fair scheduling · step 7]
  F --> I[Near-real-time scoring · step 8]
  E --> J[Learning loops · step 9]
  I --> J
  C --> K[API surface · step 10]
  J --> L[Capstone]
  K --> L
```

Read the steps in order. The foundations and ecosystem pages sit beside the path; open them when a step needs them.

## 1. Getting data in

Agents emit spans for every model call and tool call. The first problem is taking in a lot of them quickly, without losing data or crashing.

- [[otel-trace-ingestion|OpenTelemetry Trace Ingestion]]: OTLP over protobuf and JSON, batching into ClickHouse, and pushing back when the server is full.
- [[ai-infra/agent-tracing-architecture|Agent Tracing Architecture]]: events vs spans vs traces, crash-visible start/finish events, execution journal vs trace, and Postgres/ClickHouse/S3 storage.
- [[ai-infra/agent-trace-ingestion-sampling-and-debugging|Agent Trace Ingestion, Sampling, and Debugging]]: out-of-order/duplicate spans, tail sampling, cost attribution, and trace-to-eval replay.

## 2. OLAP at large scale

Billions of spans are read by tenant, time range, and text. A columnar store handles that if the table design follows the access patterns.

- [[clickhouse-trace-schema|ClickHouse Schema for Traces]]: partitions, ORDER BY keys, skip indexes, full-text pruning, and storage growth.
- [[clickhouse-query-correctness|Correct Queries over MergeTree]]: query rewrites, dedup, `FINAL`, and pagination that never skips or repeats rows.

## 3–4. Modeling the data

- [[span-data-models|Data Models for Spans and Judges]]: tables and keys for spans, conversations, tool calls, and judge outputs.
- [[trajectories-as-data|Agent Trajectories as Data]]: long multi-step runs, retries, and partial failures as data for evals, labeling, rubrics, context engineering, and RL.

## 5–8. Doing work reliably

Scoring traces, re-running evals, and syncing tables are long jobs that must survive crashes and take effect once.

- [[queues-and-workflows|Queues and Workflow Engines]]: RabbitMQ and Temporal fan-out, timeouts, retries, idempotent transitions, and reconciling orphans.
- [[postgres-to-clickhouse-cdc|Postgres to ClickHouse CDC]]: keeping app data in sync with the analytics store, plus backfills.
- [[multi-tenant-fair-scheduling|Multi-tenant Fair Scheduling]]: stopping one busy tenant from starving the rest.
- [[llm-calls-at-scale|Near-real-time LLM Scoring]]: batching, rate limits, backoff with jitter, failure handling, and cost.

## 9–10. Closing the loop

- [[learning-loops|Learning Loops]]: what to learn from in production runs and how it flows back to the agent.
- [[api-surface-design|API Surface Design]]: one core API for the UI, SDKs, MCP servers, and integrations.

## Beside the path

- [[agent-infra-foundations|Foundations]]: distributed systems, API design, data modeling, reliability, feature flags, and design docs.
- [[agent-infra-ecosystem|Ecosystem]]: Kafka, Spark, Flink, Ray, orchestrators, tracing backends, eval and labeling tools, and vector search.
- [[agent-infra-capstone|Capstone: Trace to Eval Pipeline]]: a practice project that joins every step.

## Key trade-offs

- **Drop vs block on overload**: telemetry can usually lose a little data; blocking the app it observes is worse.
- **Dedup at write vs at read**: write-time dedup costs a lookup per row; read-time dedup (`FINAL`, `argMax`) costs every query.
- **Queue vs workflow engine**: a queue moves messages; a workflow engine also remembers where a multi-step job got to.

Related tracks: [[ai-infra/index|AI Infra]] covers the agent runtime itself, and [[storage-engineering/index|Storage Engineering]] covers how columnar parts and merges work on disk.
