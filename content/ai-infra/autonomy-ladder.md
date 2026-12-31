---
title: Autonomy Ladder
tags: [ai-infra]
date: 2026-10-26
description: "Add flexibility in order: one model call, retrieval, a workflow, then a bounded agent."
---

The autonomy ladder is the order in which to give a model more freedom: one model call, then retrieval, then a fixed workflow, then a bounded agent inside that workflow, then a durable runtime. Each step up adds flexibility and also more ways to fail.

```mermaid
flowchart LR
  Call[one model call] --> Retrieval[retrieval]
  Retrieval --> Workflow[workflow]
  Workflow --> Agent[bounded agent]
  Agent --> Runtime[durable runtime]
```

Give the model only the decisions code can't make yet. A **workflow** follows steps you wrote in advance. An **agent** picks its next action based on what it has seen so far. A good design often puts one flexible agent step inside an otherwise fixed workflow.

Two questions belong to different layers. "Which tool next?" belongs to the harness. "May this customer run it now, and how do we recover if it fails?" belongs to the runtime ([[Multi-tenant Agent Runtime]]).

## When to climb
Stay on a rung until the reason to leave it is true.

| Situation | Design | Upgrade when |
|---|---|---|
| Transform known input once | One model call with structured output | The model needs external facts or actions |
| Answer from a collection | Retrieval plus one grounded call | The query needs several adaptive searches ([[Retrieval and Grounding]]) |
| Known steps | A deterministic workflow. Code owns order, branches, retries, and effects | The next step depends on new evidence |
| Choose among tools for several turns | A bounded agent inside a workflow | The task must survive failures and the small loop already passes behavioral tests ([[Durable Runs]]) |

Start with one vertical slice: one goal, one read-only tool, one successful trace, one deliberate failure, and one evaluation set. Do not add planning, memory, parallelism, or many tools first.

## The contract before the prompt
Write the contract before writing the prompt.

1. Goal, including what is out of scope.
2. Success: an output schema and a testable completion condition.
3. Authority: allowed tools, resources, identities, and destinations.
4. Limits: steps, time, tokens, cost, output size, and retries.
5. Evidence: which inputs, observations, citations, decisions, and versions to record.

For example, a small document-search agent might get this policy:

| Field | Value |
|---|---|
| Tools | `search_documents`, `read_document` |
| Limits | 6 steps, 30 seconds, 12 retrieved chunks |
| Stops on | a supported answer, not enough evidence, or a used-up budget |

Each turn of the loop works like this:

1. Build a size-limited context and ask the model for text or a typed tool call.
2. Check the call's shape and the policy, and record what is about to happen.
3. Run it through trusted code with a deadline and store the result.
4. Decide whether to continue, stop, wait, cancel or fail.

Completion is checked against evidence. The model saying "done" is not enough.

Terminal states include success, explicit failure, cancellation, deadline, exhausted budget, or a wait that names the event required to resume.

## Why not start with an agent?

A fixed retrieval workflow is easier to test. Once the model picks the actions, two runs of the same input can take different paths, loops can run away, and stop rules get harder to get right.
