---
title: Dynamic Agent Workflows
description: A coding agent writes a small script that spawns and coordinates subagents, shaped to the task in front of it.
tags: [ai-infra, agents]
date: 2026-11-03
---

A dynamic workflow is a short script that an agent writes for one task, and the script spawns and coordinates its subagents. Instead of one agent planning and doing everything in one context window, each subagent gets its own clean window and one narrow goal ([source](https://claude.com/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code)).

Think of it as the agent building a small custom [[Agent Harness]] for the job, then running it.

## Why split the work?

One long context breaks down on long, very parallel, highly structured or adversarial tasks. It tends to fail in three ways:

- **Agentic laziness**: stopping early and calling it done, for example after 35 of 50 items in a security review.
- **Self-preferential bias**: preferring its own findings when asked to judge them.
- **Goal drift**: losing the original goal over many turns. Each summary after compaction is lossy, so "don't do X" rules get dropped.

Separate subagents, each with one focused goal, guard against all three.

## How it works

The workflow is a JavaScript file with three building blocks: `agent()` spawns one subagent, and `parallel()` and `pipeline()` compose many. Plain `JSON`, `Math` and `Array` help process results. The script can pick the model for each agent and whether it runs in its own git worktree. An interrupted workflow resumes where it stopped.

```mermaid
flowchart LR
  T[task] --> C[classifier agent]
  C --> F1[worker 1]
  C --> F2[worker 2]
  C --> F3[worker N]
  F1 --> V[adversarial verifier]
  F2 --> V
  F3 --> V
  V --> S[synthesize: waits for all]
```

A static workflow (a fixed script around a headless agent) has to handle every edge case, so it ends up generic. A dynamic one is written for this task only.

## Six patterns

| Pattern | What it does |
|---|---|
| Classify-and-act | A classifier agent picks the task type and routes it |
| Fan-out-and-synthesize | Many agents each take a slice; a barrier step merges their structured outputs |
| Adversarial verification | A second agent checks each output against a rubric |
| Generate-and-filter | Make many ideas, dedupe, keep only those that pass checks |
| Tournament | N agents try the same task; a judge compares pairs until one wins |
| Loop until done | Keep spawning agents until a stop condition, such as no new findings |

Sorting shows why these help. Ranking 1,000 support tickets by severity in one prompt degrades and does not fit in context. A tournament gives each pairwise comparison its own agent, and the deterministic loop holds the bracket. Comparing two items is more reliable than scoring one in isolation.

Migrations follow the same shape: list the call sites or failing tests, spin off one agent per fix in its own worktree, have another agent review it adversarially, then merge.

## When not to use one

Workflows spend more tokens. Most ordinary coding tasks do not need a panel of five reviewers. Parallelism and specialization have to earn their coordination cost. You can cap spend with an explicit token budget in the prompt.

> [!important]
> Split the work when one context would get lazy, biased or lose the goal. Otherwise a single agent is cheaper.

Related: [[long-running-harness|Long-Running Agent Harness]], [[router-worker-agents|Router and Worker Agents]], [[llm-judges|LLM Judges]].

## Sources

- [A harness for every task: dynamic workflows in Claude Code](https://claude.com/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code)
