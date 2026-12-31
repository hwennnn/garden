---
title: Structured Output
description: A schema makes model output parseable, but only the application can check the domain and authorization gates, repair once, and fail with a typed outcome.
tags: [ai-infra]
date: 2026-10-26
---

**Structured output** means asking a model to answer in a fixed shape, usually JSON that matches a schema, so code can read it. A provider's schema mode cuts down on broken JSON. But an answer can match the schema and still be made up, out of date, outside business rules, or about a record the caller isn't allowed to touch.

```mermaid
flowchart LR
  R[model response] --> P{1: parse}
  P --> S{2: schema}
  S --> D{3: domain}
  D --> A{4: authorization}
  A --> OK[accept]
  P & S & D -.repairable.-> Fix[repair once]
  A -.denied.-> Deny[typed denial]
```

## Four checks after the model answers

1. **Parse:** can the response be decoded at all?
2. **Schema:** are the types, fields, enum values and limits right?
3. **Domain:** do the IDs exist, does the math add up, is the state change allowed?
4. **Authorization:** may this logged-in user do this action?

Only your application can run all four, because only it has the current, trusted data. Before parsing, check whether the provider reported a refusal or a cut-off answer, and record those apart from plain bad JSON.

## Repair once, then fail with a reason

A **repair loop** sends the validation errors back and asks for a fixed answer, with a hard cap on retries. A **typed failure** labels why the call failed: refusal, parse error, schema error, domain error, permission denied, provider outage, or out of budget. Labels stop "catch every error and ask again" from turning into an endless loop.

For example, a missing required field may be fixable: send the exact error and the original input once. A request for another customer's record is a permission denial. Retrying or switching models must never turn that into a success. The repair call gets no new data access, and it counts against the same cost and time budget.

| Check | Proves | Does not prove |
|---|---|---|
| Provider schema | Shape, types, enums | Values are true or allowed |
| Domain check | IDs exist, state changes are legal | The caller may act |
| Authorization check | This user may do this now | The answer is useful |

> [!important]
> Matching the schema is not the same as correct, and correct is not the same as allowed. Keep all four checks in application code.

## Decision models

Many calls in an agent loop don't need prose. They pick a route, score relevance, or answer yes or no. A **decision model** takes structured input plus fixed questions and returns typed answers with probabilities, never free text. One such model answers most calls in about 100 ms.

- Keep control flow, fixed rules and side effects in code.
- Break a broad judgment into narrow questions, each about one property.
- Give each question only the context it needs.
- Ask independent questions in one request so they run in parallel, then combine the answers in code.
- Set a probability threshold per action, higher for risky ones, and test it on labeled examples. Calibrated probabilities still don't guarantee any single answer is right.

The same shape fits a fast trading loop: live prices in, buy or sell with a confidence out, and code sends the order ([[agent-budgets|Agent Budgets]]).

Related: [[durable-runs|Durable Runs]] for side effects after validation, and [[prompt-injection|Prompt Injection]].

## Sources

- [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output)
- [How to build with a decision model](https://docs.typesafe.ai/concepts/how-to-build-with-system-one)
- [Routing by probability](https://docs.typesafe.ai/patterns/probability-routing)
- [A live redesigner on a decision model](https://x.com/0xMovez/status/2103177715125752176)
- [A decision model in a trading loop](https://x.com/oragnes/status/2100400215245377895)
