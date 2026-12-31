---
title: Agent Planning and Replanning
description: How agents decompose complex tasks into plans, when to replan after tool feedback, and why static upfront plans fail on long horizons.
tags: [ai-infra, agents, orchestration]
date: 2027-01-01
---

**Agent planning** breaks an open-ended goal into smaller executable steps before or during execution. **Replanning** revises the remaining steps when a tool output, error, or changed environment invalidates an earlier assumption.

Suppose you ask a coding agent to migrate an API endpoint from REST to GraphQL. If it dives straight into editing files without a plan, it forgets dependent tests and types. If it writes a rigid 12-step plan upfront and step 3 reveals that the auth middleware is shared with billing, sticking blindly to steps 4–12 breaks production.

## Reactive loops vs Plan-and-Execute

Most agents sit on a spectrum between deciding one step at a time and sketching a task graph upfront:

| Pattern | How it works | Strengths | Where it breaks |
|---|---|---|---|
| **ReAct (interleaved loop)** | Think, act, observe, repeat one turn at a time ([ReAct](https://arxiv.org/abs/2210.03629)) | Adapts immediately to surprises; zero planning overhead | Loses sight of the big picture on 20+ step tasks; wanders |
| **Static Plan-and-Execute** | Generate full step list once, then run each step | Cheap; easy to review before running | Fragile whenever an early step returns unexpected data |
| **Dynamic Replanning** | Maintain an explicit plan object; update it after milestones or failures | Keeps global direction while adapting to reality | Extra planner calls; can thrash if replanning triggers on minor noise |

## Task decomposition: lists vs DAGs

Good **task decomposition** splits a goal into units that are independently verifiable and fit inside one clean context window. Two structures dominate:

- **Sequential checklists** work when every step depends on the previous step's output (read schema, write migration, run test suite).
- **Directed Acyclic Graphs (DAGs)** express explicit dependencies so independent branches can run in parallel (for example, auditing frontend types and backend handlers concurrently before a final integration check). See [[parallel-agent-patterns|Parallel Agent Patterns]] and [[dynamic-workflows|Dynamic Agent Workflows]].

Every decomposed sub-task needs a **done condition** (a passing test, a non-empty query result, a schema-valid JSON artifact), not just a verb. Without a checkable exit criterion, the executor cannot tell whether to advance or replan.

## Replanning triggers and loop control

Replanning after every single tool call wastes tokens and causes plan thrashing. Trigger a replan only on concrete signals:

```mermaid
flowchart TD
    A[Goal] --> B[Planner creates task graph]
    B --> C[Execute next ready step]
    C --> D{Step verified?}
    D -->|yes, more steps| C
    D -->|yes, all done| E[Final verification]
    D -->|no: assumption broken or retry limit hit| F{Replan budget left?}
    F -->|yes| B
    F -->|no| G[Stop and escalate with failure trace]
```

Concrete triggers that justify replanning:

- **Invalidated precondition:** a file, table, or API endpoint does not exist where expected.
- **Repeated local failure:** the same step fails twice with the same error class, meaning a local retry will not fix a structural problem. Structured [[tool-engineering|tool errors]] help the agent tell these apart from simple input mistakes.
- **Budget threshold:** remaining token or wall-clock budget is too small for the original plan, so the planner must switch to a narrower fallback.

## Error compounding over long horizons

If each step in a sequential plan has a 95% chance of succeeding and errors are not caught early, a 20-step plan succeeds only `0.95^20 = 35.8%` of the time. Long-horizon planning works only when you shorten the unverified chain:

- **Verify between steps** with deterministic checks (tests, linters, schema validators) so errors are caught at step 3 instead of compounding through step 20.
- **Keep control flow deterministic** whenever the task structure is known in advance; put scheduling, retries, and state persistence in ordinary workflow code rather than an LLM planner (see [[deterministic-agent-orchestration|Deterministic Agent Orchestration]]). [[long-lived-agent-architecture|Long-Lived Agent Architecture]] shows how a durable mailbox and reconciliation loop track delegated work across restarts.

> [!important]
> Treat a plan as a living artifact stored outside the chat history—not prose buried 30 turns back—and cap replanning depth so a stuck agent fails fast instead of looping.

## Sources

- [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629)
- [Building Effective Agents (Anthropic)](https://www.anthropic.com/engineering/building-effective-agents)
