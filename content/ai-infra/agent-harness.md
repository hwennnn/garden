---
title: Agent Harness
description: The code that runs a bounded observe-model-tool loop and checks every proposed action.
tags: [ai-infra]
date: 2026-11-05
---

An agent harness is the code that lets a model use tools in a loop. The model asks for the next step. The harness checks the request, runs it, and hands back the result. [[minimal-coding-agent|Build a Minimal Coding Agent]] shows a working version in about 70 lines.

## The loop from scratch

You start with a goal and whatever results you already have. You send them to the model, along with the list of tools it may ask for. The model replies with a final answer, one or more tool calls, or a reason to stop.

```mermaid
flowchart TD
  O[Observe task and results] --> M[Call model]
  M --> D{Tool calls?}
  D -->|no| S[Check completion or stop]
  D -->|yes| V[Validate names and arguments]
  V --> A{Permission and budget?}
  A -->|no| W[Wait for approval or stop]
  A -->|yes| T[Run tools]
  T --> R[Record each result]
  R --> O
```

Take a weather task. The user gives a city, and the model asks for a weather lookup. Your code runs the lookup and sends the result back, tagged with that call's ID. The model then writes the answer. Plain code connects these steps; you don't need a framework ([tool-calling flow](https://developers.openai.com/api/docs/guides/function-calling)).

One reply can ask for several tools. Send back a result or a clear error for every call ID. If one lookup fails, say so. Don't report it as a success.

## The tool contract

A function tool has a name, a description, and a JSON Schema for its arguments. When the model calls it, the reply holds the name, the arguments as JSON, and a call ID. Keep this definition apart from the function that does the work.

| Part | What it does |
|---|---|
| Name and description | Say what the tool does and when to use it |
| Properties and types | Define the argument fields |
| Required fields and enums | Rule out missing values and bad choices |
| No extra fields | Reject arguments the schema doesn't list |
| Call ID | Match each result to its request |

Strict schemas check the shape of the arguments. They don't check whether a value makes sense or is allowed. Look up the tool in a fixed registry, and reject any name that isn't there. Never run a function name the model made up ([function definitions](https://developers.openai.com/api/docs/guides/function-calling)).

For tools that change things, ask a person to approve before running. Show the real destination and arguments. Treat whatever a tool returns as data, never as new instructions. These checks lower the risk of prompt injection, but they can't rule it out ([agent safety](https://developers.openai.com/api/docs/guides/agent-builder-safety)).

## Memory and stop rules

The scratchpad holds the current plan and short-lived working notes. Persistent memory keeps chosen facts outside the context window. Neither one proves that a tool action really happened. Store real results and approvals in [[durable-runs|Durable Runs]], apart from any summaries. [[state-context-and-memory|State Context and Memory]] explains what enters the next call, and [[session-vs-memory|Session vs Memory]] shows how a conversation's history differs from durable memory.

Stop when the result is checked and done, when a person needs to decide, or when a hard limit is hit. Count steps, time and tokens in code. Telling the model to stop is not enough on its own. Step limits and human checkpoints keep the loop from running forever ([agent design](https://www.anthropic.com/engineering/building-effective-agents)).

## Six-stage tool pipeline and minimal harnesses

Production harnesses rarely run a tool in one line. Each tool call moves through six stages: **render** (display the call), **permission check** (confirm the caller is allowed), **pre-hook** (custom script before execution), **checkpoint** (snapshot files before destructive edits), **execute**, and **post-hook** (logging or cleanup after execution) ([building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)). For crash recovery mid-tool-call, write intent before execution and results after as described in [[durable-runs|Durable Runs]].

Keep the harness lean unless evals prove extra tools help. In Databricks repository evals, a minimal four-tool harness (`read`, `bash`, `edit`, `write`) with a ~170-line prompt beat heavier setups because strong models fetch missing details via shell calls ([minimal harness evals](https://x.com/QuantumTransf/status/2079783846376354251)). Also watch for **model-harness coupling**: models post-trained on one native harness can invent that harness's parameter names when dropped into a different edit tool schema ([Pi dev notes](https://x.com/MaxForAI/status/2091056022551187579)). See [[agent-infra-and-harnesses|Agent Infrastructure and Harnesses]] for the full architecture.

## Common failures

### Repeated calls
**Symptom:** The same failed request keeps appearing.

**Cause:** The tool results don't help the model make progress, and nothing ends the loop.

**Fix:** Enforce [[agent-budgets|Agent Budgets]] and return a clear stopping reason.

### Invented tools or overflowing context
**Symptom:** A call names an unavailable tool, or the next request no longer fits.

**Cause:** Nothing outside the model enforces the tool list or the context budget.

**Fix:** Reject unknown tools. Keep only the history that matters and shorten older results before the next call ([context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).

### Partial tool failure
**Symptom:** Some calls finish while others fail or time out.

**Cause:** The harness treats a group of calls as one all-or-nothing result.

**Fix:** Record each outcome on its own. If a write's response got lost, check whether the write happened before you retry; see [[durable-runs|Durable Runs]].

> [!important]
> A tool call is a proposal. The harness, not the model, decides whether it runs.

Related: [[agent-guardrails|Agent Guardrails]], [[testing-agents-and-harnesses|Testing Agents and Harnesses]], [[evaluation|Evaluation]], [[dynamic-workflows|Dynamic Agent Workflows]], [[temporal-agent-workflows|Temporal Agent Workflows]], [[context-compaction-and-retrieval|Context Compaction and Retrieval]].

## Sources
- [Function calling](https://developers.openai.com/api/docs/guides/function-calling)
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [Safety in building agents](https://developers.openai.com/api/docs/guides/agent-builder-safety)
- [What is a harness?](https://x.com/theo/status/2113424203345265053)
- [Building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)
- [Minimal harness evals (Databricks / Pi)](https://x.com/QuantumTransf/status/2079783846376354251)
- [Pi dev notes on long-running harnesses](https://x.com/MaxForAI/status/2091056022551187579)
