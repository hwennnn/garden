---
title: Agent Trajectories as Data
description: Modeling long agent runs, with their spans, tool calls, and retries, as tables that support evals, human labeling, rubrics, context debugging, and training data.
tags: [agent-infra-engineering, ai-infra]
date: 2026-10-28
---

A trajectory is the full record of one agent run: every model call, tool call, observation, retry, and the final result, in order. Stored well, the same trajectory serves debugging, evals, human review, and training. Stored as one big JSON blob, it serves none of them at scale.

## Spans as the backbone

OpenTelemetry's GenAI conventions (still in Development status) already name the main pieces. An `invoke_agent` span wraps the run, model call spans sit inside it, and `execute_tool` spans record tool calls with `gen_ai.tool.call.id`. Token counts go in attributes such as `gen_ai.usage.input_tokens`, and `gen_ai.conversation.id` ties turns together.

```mermaid
flowchart TD
  R[invoke_agent run] --> M1[model call 1]
  R --> T1[execute_tool search]
  T1 --> T1r[retry of search]
  R --> M2[model call 2]
  R --> F[final answer]
```

Following the conventions means any OTLP-speaking agent framework can feed the same tables ([[otel-trace-ingestion|OpenTelemetry Trace Ingestion]], [[llm-observability|LLM Observability]]).

## Tables, not blobs

Split a trajectory into narrow tables that join on `trace_id`: spans, payloads, scores, and human labels. [[span-data-models|Data Models for Spans and Judges]] gives the columns and keys. Keep retries as their own spans linked to the original; hiding them makes a flaky tool look reliable. Record partial failures the same way: a run that finished with one failed step is data, not noise.

## Evals, rubrics, and labeling

An eval runs graders over a set of trajectories ([[evaluation|Evaluation]]). A rubric is a written list of criteria a grader, human or model, scores against. Version both: a score means nothing without the rubric and grader that made it.

Labeling queues pick trajectories worth a human look: failures, disagreements between graders, or a random sample. Store labels with the exact span IDs they refer to so they survive re-ingestion.

## Context and training data

Context engineering is choosing what goes into the model's next call. With per-step spans you can rebuild exactly what the model saw at step 12 and test a different context against it ([[state-context-and-memory|State, Context, and Memory]]).

For reinforcement learning, a trajectory is a sequence of states, actions, and rewards. Scores and labels become rewards, and filtered trajectories become fine-tuning examples. That only works if each step's input is stored exactly, not summarized.

> [!important]
> Store what the model actually saw at each step. You can always summarize later; you can't recover a prompt you didn't keep.

## Projects

- Instrument a small tool-using agent with OTLP using the GenAI attribute names, then write a query that lists every tool call that needed a retry.
- Build a scores table and a tiny grader. Re-run it with a changed rubric and show both versions side by side.

## Sources

- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai)
- [GenAI agent spans](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md)
- [Reinforcement Learning: An Introduction](http://incompleteideas.net/book/the-book-2nd.html)
