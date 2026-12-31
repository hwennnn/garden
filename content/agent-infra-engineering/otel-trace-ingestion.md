---
title: OpenTelemetry Trace Ingestion
description: How OTLP carries spans over gRPC and HTTP, and how an ingest service batches, limits memory, and pushes back to stay up at high span rates.
tags: [agent-infra-engineering, observability]
date: 2026-10-28
---

Trace ingestion is the front door of an observability backend. It accepts spans from many clients, checks them, and hands them to storage.

Agent systems make this harder because one run emits a span for each model call, tool call, and retry. The ingest service has to absorb bursts without losing data or running out of memory.

For out-of-order and duplicate span handling, head vs tail sampling, and keeping billing separate from sampled traces, see [[ai-infra/agent-trace-ingestion-sampling-and-debugging|Agent Trace Ingestion, Sampling, and Debugging]].

## What OTLP sends

OTLP is the OpenTelemetry protocol. A client sends an `ExportTraceServiceRequest` and gets one response back.

- **gRPC** on port 4317, or **HTTP POST** to `/v1/traces` on port 4318.
- HTTP bodies are binary protobuf (`application/x-protobuf`) or JSON (`application/json`), with the same schema.
- In OTLP JSON, `traceId` and `spanId` are hex strings, not base64, and enums are integers.
- Servers must support gzip and must cap request size; 64 MiB is the recommended default.

Protobuf is smaller and cheaper to parse, so most high-volume senders use it. Accepting JSON on the same port helps browsers and quick scripts.

## Batching and throughput

The spec gives the ceiling for one client: `max_concurrent_requests * max_request_size / (latency + server_time)`. With 100 spans per request, one request in flight, and 500 ms round trip, that is only 200 spans/s. Bigger batches and more requests in flight raise it.

On the server side, the same idea applies to storage. Columnar stores want large, infrequent inserts, so the ingest service buffers spans and flushes by size or time, whichever comes first.

```mermaid
flowchart LR
  C[SDKs / agents] -->|OTLP| R[receiver]
  R --> V[validate + limit]
  V --> Q[bounded buffer]
  Q -->|flush by size or time| S[(ClickHouse)]
  Q -. full .-> P[429 / UNAVAILABLE + Retry-After]
```

## Backpressure

When the server can't keep up, it should say so instead of buffering forever.

- Over HTTP, reply `429` or `503`, optionally with `Retry-After`. Clients retry `429`, `502`, `503`, `504` and must not retry `400`.
- Over gRPC, reply `UNAVAILABLE`, optionally with `RetryInfo`.
- A **partial success** reply says how many spans were rejected; the client must not retry it.

The OpenTelemetry Collector's memory limiter processor shows a common pattern: a soft limit where it starts refusing new data, and a hard limit where it also forces garbage collection. Put it first in the pipeline so refusals happen before work is done.

> [!important]
> OTLP accepts that retries after a lost reply can create duplicate spans. Make storage tolerate duplicates (see [[clickhouse-query-correctness|Correct Queries over MergeTree]]) rather than trying to prevent them at the door.

## Try it

- Write a small OTLP/HTTP receiver that decodes protobuf and JSON and writes to a file. Load test it with `telemetrygen` and find the span rate where it falls over.
- Add a bounded buffer and return `429` when it is full. Graph accepted, rejected, and dropped spans.
- Put a Collector in front with the batch and memory limiter processors and compare tail latency.

## Sources

- [OTLP specification](https://opentelemetry.io/docs/specs/otlp/)
- [OTLP protobuf definitions](https://github.com/open-telemetry/opentelemetry-proto)
- [Collector memory limiter processor](https://github.com/open-telemetry/opentelemetry-collector/tree/main/processor/memorylimiterprocessor)
- [Collector batch processor](https://github.com/open-telemetry/opentelemetry-collector/tree/main/processor/batchprocessor)
- [telemetrygen load generator](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/cmd/telemetrygen)
