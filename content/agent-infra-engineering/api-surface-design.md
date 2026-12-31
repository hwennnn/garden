---
title: API Surface Design
description: Designing one set of APIs that serves a web UI, client SDKs, MCP servers, and outside integrations for a trace and eval platform.
tags: [agent-infra-engineering, backend]
date: 2026-10-28
---

An observability platform has several kinds of callers: its own web UI, SDKs inside customer code, MCP servers that let agents query it, and integrations such as webhooks. API surface design is deciding what each one can call and keeping them built on one core so they don't drift apart.

```mermaid
flowchart TD
  SDK[SDKs] -->|OTLP + REST| G[API gateway: auth, tenant, limits]
  UI[web UI] -->|REST / GraphQL| G
  MCP[MCP server] -->|REST| G
  INT[integrations] -->|webhooks out, REST in| G
  G --> CORE[core services: ingest, query, evals]
```

## Ingest vs query

Keep ingest and query as separate surfaces. Ingest should speak OTLP so any OpenTelemetry SDK works without your code ([[otel-trace-ingestion|OpenTelemetry Trace Ingestion]]). Query is your own resource API: projects, traces, spans, datasets, evals, scores. Separating them lets you scale and rate limit each on its own.

## Resource API rules

- Name resources as nouns with stable IDs: `/projects/{id}/traces/{trace_id}`.
- Page with opaque cursors, never offsets ([[clickhouse-query-correctness|Correct Queries over MergeTree]]).
- Accept an idempotency key on every create ([[idempotency|Idempotency]]).
- Return long jobs, like starting an eval run, as a job resource the caller polls or gets a webhook for ([[async-jobs|Async Jobs]]).
- Version in the path or a header, and add fields instead of changing them.

Writing the API as an OpenAPI document first lets you generate typed SDKs and docs from one source.

## SDKs

An SDK wraps both surfaces: it sets up OTLP export with sensible batching and adds helpers for the query API. It must never crash or block the host app. If the backend is down, it drops data and counts what it dropped.

## MCP servers

The Model Context Protocol lets an agent call tools that a server exposes, along with resources and prompts. An MCP server for a trace platform might offer "search traces", "get trace", and "list failing evals". Keep its tools thin wrappers over the public API, with the caller's own permissions ([[mcp-authorization|MCP Authorization]]), and return small, summarized results; a raw 5 MB trace overflows an agent's context.

## Integrations

Outgoing webhooks tell other systems about events such as "eval finished" or "score below threshold". Sign them, retry with backoff, and let receivers dedup by event ID ([[webhooks|Webhooks]]).

> [!important]
> Every surface goes through the same auth, tenancy, and rate limits. A side door for the UI or the MCP server becomes the security hole.

## Projects

- Write an OpenAPI spec for traces and scores, generate a client, and use it from a tiny MCP server with two tools.

## Sources

- [OpenAPI specification](https://spec.openapis.org/oas/latest.html)
- [API Improvement Proposals](https://google.aip.dev/)
- [Model Context Protocol specification](https://modelcontextprotocol.io/specification/latest)
- [OpenAPI Generator](https://openapi-generator.tech/)
