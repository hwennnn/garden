---
title: Trace-to-Eval Pipeline
description: How OpenTelemetry GenAI traces feed online monitors, trace mining, PII-scrubbed golden datasets, and offline regression suites.
tags: [ai-infra, evals, observability]
date: 2026-12-24
---

A **trace-to-eval pipeline** captures every step an AI agent takes in production, such as every model call, tool call, retry and human approval, and turns real failures into permanent automated tests.

Without this loop, offline test sets go stale as real users try things you never imagined, and bugs you fix by hand quietly return on the next prompt or model update.

**Concrete example.** Suppose a support agent tries to look up an order, passes the wrong date format to a tool, retries four times, and gives up. If you record that run as a structured trace, you can spot the retry loop, strip the customer's email address, save the exact input and tool outputs as a frozen test case, and run it in CI (continuous integration) on every future change so that bug stays fixed.

[[llm-observability|LLM Observability]] covers single-trace basics and cost levers. [[otel-trace-ingestion|OpenTelemetry Trace Ingestion]] and [[trajectories-as-data|Agent Trajectories as Data]] cover the ingest and storage backend. This page connects instrumentation to evaluation and continuous improvement.

```mermaid
flowchart LR
  Run[Agent run] -->|OTLP spans| Store[OTel Collector + Trace Store]
  Store --> Online[Online sampled checks]
  Store --> Mine[Session viewer + failure & cost mining]
  Mine --> Scrub[Scrub PII + label first mistake]
  Scrub --> Golden[Golden dataset + frozen fixtures]
  Golden --> CI[Offline CI evals]
  CI --> Fix[Fix harness, tools, or prompts]
  Fix --> Run
```

## Instrumenting with OpenTelemetry GenAI

**OpenTelemetry (OTel)** is an open standard for recording software activity. A **trace** is the record of one complete task from start to finish, and a **span** is one timed step inside that trace (such as a single model call or tool call).

Emit one trace per task so every step shares the same trace ID. The [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai) define standard span and attribute names so traces stay portable across model providers and frameworks. Note that the specification is still in Development status, so pin the schema version you emit ([OpenTelemetry GenAI README](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/README.md)).

Structure each run as a tree of spans:

| Element | Convention name | What it records |
|---|---|---|
| Agent run | `invoke_agent` span | Root span for one task attempt, carrying `gen_ai.conversation.id` and durable `run_id` |
| Model call | `chat` span | Model name, finish reason, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens` |
| Tool call | `execute_tool` span | Tool name, latency, status, `gen_ai.tool.call.id`, and deterministic `op_id` |
| Retry | Sibling span | Emitted as a new sibling span; never overwrite the failed attempt |
| Policy / approval | Span event | Policy version, `allow`/`deny`/`ask`, and how long the run waited for approval |

Keep raw prompts, large tool payloads, and secrets out of default span attributes and metric labels. Store large payloads in object storage and attach content-addressed pointers (hash IDs) to the span instead.

## From traces to online checks

Production traces do not come with ground-truth answers, so online monitors grade what is observable right away ([offline and online evaluation](https://docs.langchain.com/langsmith/evaluation-concepts)):

- **Deterministic checks (100% of traces):** schema validity, **PII** (personally identifiable information such as emails or phone numbers) leaks, tool error rates, latency, and token budgets.
- **Sampled LLM judges (1–5% of traces):** groundedness against tool outputs, policy adherence, and refusal quality.
- **User signals:** thumbs down, immediate rephrasing, escalation to a human, or mid-task drop-off ([agent evals](https://x.com/luhsnaa/status/2116919712156430385)).

Never re-execute write tools (like charging a card or sending an email) just to grade an old production trace. Score the recorded tool outputs and final state instead.

## Inspecting and mining production traces

Observability only pays off when you inspect trajectories systematically:

- **Session-level inspection:** a trajectory viewer lets engineers inspect tool sequences, retries, and handoffs across sessions instead of searching raw JSONL (newline-delimited JSON) files ([AgentsView](https://www.agentsview.io/); [AgentsView session observability](https://x.com/LinearUncle/status/2093530915037487313)).
- **Failure mining:** search large trace corpora for repeated tool errors, long retry loops, user corrections, and abandoned runs ([trace mining](https://www.judgmentlabs.ai/blogs); [searching trace corpora](https://x.com/alexshander03/status/2118070220657217762)).
- **Cost anti-pattern detection:** one engineering organization analyzed traces across local and remote sandboxes to flag 16 cost anti-patterns, such as large MCP (Model Context Protocol) tool responses that stay in context and get billed again on later turns, or polling loops that run as model turns. The same write-up describes plans to move from periodic checks to continuous trace monitoring, and to generate skill updates automatically from recorded problems ([software factory trace analysis](https://x.com/astaxie/status/2094037954180317186)).

## Promoting traces into golden datasets and fixes

A **golden dataset** is a curated, version-controlled set of real test cases with known pass/fail rules. Turn production failures into permanent regression cases in five steps ([Building Persistent Agents](https://www.langchain.com/blog/building-persistent-agents)):

1. **Sample both failures and ordinary traffic.** Filter for tool errors, retries, and negative user signals, plus a random slice of normal runs so you catch silent mistakes.
2. **Scrub sensitive data.** Strip emails, account numbers, tokens, and personal text before copying traces into a versioned dataset.
3. **Label the failure mode.** Read the trace, note the first step that went wrong, and classify whether the fault was a bad tool schema, missing guardrail, stale context, or model reasoning error ([[error-analysis|Error Analysis]]).
4. **Freeze fixtures.** Save the tool responses or mock database snapshot alongside the prompt so CI replays do not depend on live external APIs, and add a deterministic assertion or calibrated [[llm-judges|judge]] in your [[eval-harness|eval harness]].
5. **Fix the harness before the prompt.** Prefer structural fixes (tighter tool schemas, deterministic code checks, better compaction, updated skills) over brittle prompt wording, then verify the new eval passes before shipping ([[learning-loops|Learning Loops]]).

Attach eval verdicts back to the original trace ID so engineers and search agents can filter millions of traces by failure mode ([[evals-as-indexes|Evals as Indexes]]).

> [!important]
> Every production failure you debug by hand should end as a scrubbed, frozen trace in your eval suite, keeping the same schema from tracing through grading so the same bug cannot return silently.

Related: [[llm-observability|LLM Observability]], [[trajectories-as-data|Agent Trajectories as Data]], [[evals-as-indexes|Evals as Indexes]], [[eval-harness|Eval Harness]], [[self-improving-agent-loops|Self-Improving Agent Loops]].

## Sources

- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai)
- [OpenTelemetry GenAI semantic conventions README](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/README.md)
- [Evaluation concepts (LangSmith)](https://docs.langchain.com/langsmith/evaluation-concepts)
- [Building Persistent Agents (traces and evals)](https://www.langchain.com/blog/building-persistent-agents)
- [Everything you need to know about agent evals](https://x.com/luhsnaa/status/2116919712156430385)
- [Running a software factory efficiently at scale (trace anti-patterns)](https://x.com/astaxie/status/2094037954180317186)
- [AgentsView](https://www.agentsview.io/)
- [Session-level agent observability](https://x.com/LinearUncle/status/2093530915037487313)
- [Judgment Labs engineering blog (trace search)](https://www.judgmentlabs.ai/blogs)
- [Mining large trace corpora](https://x.com/alexshander03/status/2118070220657217762)
