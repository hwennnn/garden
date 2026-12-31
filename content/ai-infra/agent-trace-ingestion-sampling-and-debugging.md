---
title: Agent Trace Ingestion, Sampling, and Debugging
description: Handling out-of-order and duplicate spans, head vs tail sampling, cost attribution, browser-agent telemetry, and turning traces into eval and replay datasets.
tags: [ai-infra, observability, tracing]
date: 2027-01-01
---

Once workers emit events and spans across multiple services—orchestrators, model proxies, tool servers, and sandboxes—data arrives out of order, duplicates happen on retry, and a single agent run may sleep for days waiting on human approval. Making traces trustworthy requires idempotent ingestion, smart sampling, and disciplined cost attribution.

## Out-of-order, duplicate, and late-arriving spans

Distributed tracing propagates a W3C `traceparent` header across HTTP calls, queues, and sandboxes so every service attaches spans to the same `trace_id` ([OpenTelemetry Traces](https://opentelemetry.io/docs/concepts/signals/traces/)). Even so, three delivery quirks are normal:

- **Missing parents during render.** A child tool span often lands in storage before its parent step span finishes. Trace viewers must render partial trees gracefully rather than dropping orphan spans.
- **Duplicate delivery on retry.** Assign deterministic, stable `span_id` values (for example, derived from `(run_id, step_number, attempt)`) so re-ingesting a span is idempotent—backed by deduplicating engines such as [ClickHouse ReplacingMergeTree](https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/replacingmergetree) with a version timestamp.
- **Late data and trace completion.** Unlike a 200 ms web request, a durable agent can pause for 48 hours awaiting approval. Decide completion using explicit terminal events (`run.completed`, `run.failed`, `run.cancelled`) plus an inactivity watermark, and allow downstream aggregate tables to recompute when late spans arrive ([Glassbox: How a trace is made](https://glassbox.hwendev.com/docs/how/traces)).

## Head vs tail sampling (and why billing stays separate)

At high volume, storing every healthy trace is expensive, yet dropping rare failures makes observability useless:

| Strategy | When it decides | Pros | Cons |
|---|---|---|---|
| **Head sampling** | Before the run starts (e.g., keep 5% by `trace_id` hash) | Zero buffering memory; cheap | Drops 95% of rare crashes, timeouts, and expensive loops |
| **Tail sampling** | After the trace finishes (e.g., keep 100% of errors, high-p95 latency, or high-cost runs + 5% of normal runs) | Captures every interesting failure | Requires trace-ID-aware routing and stateful collector buffering ([OTel Tail Sampling Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor)); struggles with multi-day runs |

```mermaid
flowchart LR
    Spans[Incoming spans] --> LB[Load-balancing exporter by trace_id]
    LB --> TS[Tail sampling collector]
    TS -->|error, slow p95, or high cost| Keep[Keep 100%]
    TS -->|healthy normal run| Sample[Keep 5%]
    Spans -->|separate unsampled path| Bill[Usage metering and billing]
```

For long-running agents, keep tail-sampling windows bounded (or sample per-step/per-episode) so collector memory does not grow unbounded. **Never drive customer billing or quota enforcement from sampled traces**—route usage events through a separate, unsampled ledger (see [[usage-metering|Usage Metering]]).

## Cost attribution and debugging

Real agent cost spans more than raw model tokens. Attach `tenant_id`, `user_id`, `workflow_id`, and `feature` to every leaf span so you can attribute:

- **Model spend:** uncached input, cached input (at discounted rate), and output tokens per provider call, which shows where [[ml-systems/inference-routing-and-latency|model routing]] or prefix reuse saves money.
- **External tool fees:** search API calls, web fetches, or third-party SaaS quotas.
- **Sandbox compute:** microVM or browser-container CPU/memory seconds, including time spent holding idle sessions before [[system-design/sandbox-snapshots-and-warm-pools|hibernation]].

Reconcile trace-level cost estimates against monthly provider invoices to catch uninstrumented retries or shadow calls.

### What to capture for a browser-agent run

Debugging a [[browser-agents|browser agent]] requires seeing both infrastructure and perception at every step (aligned with [OTel GenAI Agent Spans](https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-agent-spans/)):

1. **Runtime lifecycle:** sandbox allocation, browser startup, and session/cookie restore.
2. **Perception and context:** screenshot blob hash, DOM or accessibility tree hash, and context construction.
3. **Model inference:** TTFT, input/cached/output tokens, and chosen action.
4. **Action and verification:** click/type execution, post-action state verification diff, recovery events (checkpoint restore, worker takeover, action reconciliation), and final outcome evaluation.

## Traces as eval and replay datasets

A well-structured trace is also a test case. Because every LLM span records the exact content-addressed prompt block hashes and model response, you can reconstruct the exact prompt of a failed decision and replay it offline against Model A vs Model B.

Single-decision replay (re-running one failing turn with the same prompt) is fast and deterministic. Full-trajectory replay (letting a new model take different actions from step 1) requires simulated or containerized environments so the agent can explore new paths—see [[agent-benchmarks-and-replay|Agent Benchmarks and Replay]], [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]], and [[evaluation|Evaluation]].

> [!important]
> Make span ingestion idempotent, use tail sampling so rare failures are never dropped while keeping billing on an unsampled path, and store content-addressed inputs so every production failure can become a replayable eval case.

Related: [[agent-tracing-architecture|Agent Tracing Architecture]], [[agent-infra-engineering/otel-trace-ingestion|OpenTelemetry Trace Ingestion]], [[error-analysis|Error Analysis]].

## Sources

- [How a trace is made (Glassbox)](https://glassbox.hwendev.com/docs/how/traces)
- [OpenTelemetry Traces Concepts](https://opentelemetry.io/docs/concepts/signals/traces/)
- [OpenTelemetry GenAI Agent Spans](https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-agent-spans/)
- [OpenTelemetry Collector Tail Sampling Processor](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor)
- [ClickHouse ReplacingMergeTree Engine](https://clickhouse.com/docs/reference/engines/table-engines/mergetree-family/replacingmergetree)
