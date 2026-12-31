---
title: Observability
tags: [infra]
date: 2026-10-26
description: Traces, metrics and logs each answer a different question about a running system, and baggage ties them to the same request.
---

Observability is reading a running system from the signals it gives off. [OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/) is a common standard for collecting, processing and exporting those signals. It supports four today: traces, metrics, logs and baggage. Profiles are still under development.

Each signal answers a different question, so you need all of them.

```mermaid
flowchart LR
  M[Metric: is something wrong?] --> T[Trace: where is the time going?]
  T --> L[Log: what did that step say?]
  B[Baggage: shared request context] -.-> M
  B -.-> T
  B -.-> L
```

## Traces: where did the time go?

A trace is the path of one request through your system. Say a checkout call goes through an edge handler, an account lookup, a payment call and an order write. Each step is a **span** with a start, an end and a parent span.

The trace shows that the payment call, not the account lookup, held the request. Without it, a slow endpoint is only a total.

## Metrics: is something wrong?

A metric is a number measured at runtime: request rate, error rate, a latency histogram. Metrics are cheap because they fold many requests into one number. That makes them right for charts and alerts ("error rate over 2% for 5 minutes").

The same folding is why a metric can't tell you *which* request was slow.

> [!important]
> Don't put a request ID or user ID in a metric label. Every new label value creates a new time series, which can blow up storage ([Prometheus naming guide](https://prometheus.io/docs/practices/naming/)). Put IDs on traces and logs instead.

## Logs: what happened?

A log is a record of one event: a timeout from the payment provider, the attempt count, the error type. Write structured fields, not a sentence only a human can parse. A log answers "what was said", not "how often".

## Baggage: tying them together

Baggage is context passed along with a request, so a metric, a span and a log from the same call can be linked.

## Using them in an incident

1. **Metric**: an alert shows that something users feel has changed.
2. **Trace**: open a slow or failing request and compare it with a normal one to see *where* it went wrong.
3. **Log**: read the logs on that span to see *what* the process recorded.

## Which signal gets a new field?

| Field | Signal |
|---|---|
| Small, fixed set of values (region, status code) | Metric label |
| Event message, error details | Log |
| A hop on the request path | Span in the trace |
| Request or user ID to link signals | Trace, log or baggage |

Send all three through one pipeline, such as an OpenTelemetry collector, so you can filter and route them without changing app code. For storing logs once volume grows, see [[log-storage-at-scale|Log Storage at Scale]]. For alerts an agent can act on, see [[agent-operated-cluster|Agent-Operated Cluster]].

## Sources

- [OpenTelemetry: Signals](https://opentelemetry.io/docs/concepts/signals/)
- [Prometheus: Metric and label naming](https://prometheus.io/docs/practices/naming/)
