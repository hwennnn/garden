---
title: Usage Metering
description: How to admit agent runs against several quotas at once, reserve and settle usage, and keep billing records separate from traces.
tags: [ai-infra]
date: 2026-10-26
---

Usage metering is how a platform counts what each customer's agent runs use, so it can stop runs that go over and bill correctly. Three terms come up:

- A **rate limit** caps how many requests arrive per second or minute.
- A **quota** caps how much you use in a period, or how much you hold at once.
- A **usage fact** is a record of one thing being used, written once and never changed.

## Every limit must fit

A run uses several things at once, so treat its request as a list of amounts:

```text
request = {memory_gib: 2, tokens: 40_000, tool_calls: 12,
           egress_mib: 64, concurrency: 1, runtime_s: 900}
```

Let the run start only if the caller is signed in and allowed, their plan includes what they asked for, and **every** amount fits both the free capacity and their quota. You can use a single weighted score to decide which allowed run goes first. But never let that score hide one limit that is already used up. See [[rate-limiting|Rate Limiting]] and [[agent-budgets|Agent Budgets]].

## Reserve, use, settle

```mermaid
flowchart LR
  R[reserve estimate] --> C[use it up] --> F[settle: release the rest] --> L[match late records]
  C -->|ran out| T[top up or stop]
  T --> C
```

1. **Reserve** an estimate before the run starts.
2. **Use** against that reservation. If it runs out, top up from the remaining credit in one step, or stop at a hard ceiling.
3. **Settle** at the end by releasing what was not used. Reserved always equals used plus released.
4. **Match** any late usage records against the settled total.

For example, reserve 40,000 tokens, use 31,000, release 9,000.

## Counting each event once

Give each usage fact a key of `(tenant, source, event_id)`. The same event arriving twice is a duplicate and is ignored. A different payload under the same key is put aside for a human, not silently overwritten. Saving the fact, changing the credit and settling should happen in one database transaction. See [[ledger-and-reservations|Ledger and Reservations]].

## Traces are not bills

| Record | How complete | Use it for |
|---|---|---|
| Traces | Sampled, late, may repeat or hide fields | Debugging |
| Usage facts | Counted once, never changed, priced | Billing and corrections |

To judge cost, look at **cost per accepted task**: total cost divided by the tasks that passed a fixed quality check. Retries and failures stay in the cost. Cost per attempt can look better while quality drops.

> [!important]
> Bill from usage facts, never from traces.

Related: [[agent-run-api|Agent Run API]], [[llm-observability|LLM Observability]].

## Sources

- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai)
