---
title: Near-real-time LLM Scoring
description: Scoring traces with a model shortly after they arrive, and running many model calls for evals within rate limits, with retries that back off with jitter, batching, caching, and hard cost caps.
tags: [agent-infra-engineering, ai-infra]
date: 2026-10-28
---

Near-real-time scoring means a model grades each trace within seconds to minutes of it arriving, so a dashboard or alert can show "this run looks wrong" while it still matters. Offline evals over a dataset use the same machinery at bigger volume: tens of thousands of model calls. Both need to stay under the provider's limits, retry the right errors, and know the cost before they start.

## The scoring path

A finished trace (the root span has ended, or no new spans came for a while) goes onto a scoring queue. A worker builds the grader prompt, calls the model, parses the score, and writes a row to the scores table ([[span-data-models|Data Models for Spans and Judges]]). Micro-batching, such as up to 20 traces or 2 seconds, smooths load without adding much delay.

When the model API is slow or failing, scoring should fall behind, not fall over. Let the queue grow, show "pending" in the UI, and catch up later. Never block ingest on scoring.

## Rate limits

Providers usually limit both requests per minute and tokens per minute, and reply `429 Too Many Requests` when you pass either. A `Retry-After` header, when present, says how long to wait.

Don't wait for `429`s to learn your limit. Run a client-side token bucket sized a little under the limit, and charge it by estimated tokens, not just requests ([[rate-limiting|Rate Limiting]]). Share that bucket across workers, or give each worker a fixed slice.

## Backoff with jitter

Retry `429`, `5xx`, and timeouts; don't retry `400`-type errors. Exponential backoff alone makes all failed clients retry at the same moments. Adding jitter spreads them out. "Full jitter" picks a random wait between 0 and the capped exponential delay:

```python
import random

def backoff(attempt, base=0.5, cap=30.0):
    return random.uniform(0, min(cap, base * 2 ** attempt))
```

Honor `Retry-After` over your own delay, and stop after a total time budget.

## Batching and caching

- Some providers offer an asynchronous batch endpoint that returns results later at a lower price. Use it for offline evals where waiting hours is fine.
- Cache results by a hash of model, prompt, and parameters so a re-run of an unchanged eval costs nothing.
- Keep a stable prompt prefix so provider-side prompt caching can apply, where offered.

## Cost control

Estimate tokens times price before a run and refuse runs over a budget. Count actual usage from each response and stop when the budget is spent ([[agent-budgets|Agent Budgets]], [[usage-metering|Usage Metering]]).

```mermaid
flowchart LR
  J[eval job] --> E{estimate cost}
  E -- over budget --> X[reject]
  E -- ok --> C{cache hit?}
  C -- yes --> R[result]
  C -- no --> T[token bucket] --> M[model API]
  M -- 429/5xx --> B[backoff + jitter] --> T
  M -- ok --> U[record usage] --> R
```

> [!important]
> Run each model call as a retried, idempotent step and save its output. Then a crash later in the pipeline never pays for the same call twice.

## Projects

- Write a client that keeps a 100-worker pool under a fixed tokens-per-minute limit against a mock server that returns `429` with `Retry-After`.
- Compare total time and `429` count with no jitter, equal jitter, and full jitter.

## Sources

- [Exponential backoff and jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)
- [Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- [HTTP 429 Too Many Requests (RFC 6585)](https://www.rfc-editor.org/rfc/rfc6585#section-4)
- [Retry-After header (RFC 9110)](https://www.rfc-editor.org/rfc/rfc9110#field.retry-after)
- [Handling overload](https://sre.google/sre-book/handling-overload/)
