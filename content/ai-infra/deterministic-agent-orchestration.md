---
title: Deterministic Agent Orchestration
description: Why putting AI agents in charge of other AI agents breaks at high PR volume, and when to use typed workflow engines instead of hierarchical agent-over-agent delegation.
tags: [ai-infra]
date: 2026-12-31
---

**Deterministic agent orchestration** puts regular code—a typed state machine or durable workflow engine—in charge of scheduling, retrying, pausing, and merging work produced by AI agents, instead of putting a manager LLM in charge of worker LLMs.

Putting one agent in charge of other agents feels natural when you have two or three tasks. When a codebase scales to thousands of PRs a month (for example, T3 Code merging nearly 7,000 PRs in a single month), agent-over-agent supervision starts dropping tasks, looping on transient failures, and burning tokens on coordination mistakes that deterministic code handles in microseconds.

## Where hierarchical agent delegation shines

Hierarchical multi-agent setups still have a clear place when work is ambiguous and open-ended:

- **Proactive top-level delegator:** creates child sessions and routes decisions back to the human across multiple entrypoints (mobile, Slack, desktop, API).
- **Outcome-owning child agents:** own large, poorly specified tasks end to end, with recursive delegation when a subtask turns out bigger than expected.
- **Elastic compute and model routing:** spin up the right OS, VM, or GPU per job and pick the right model family per role.
- **Delegated scoped identity:** each child agent gets its own narrow credentials, permissions, and budget cap rather than inheriting full admin keys (see [[agent-credential-brokering|Agent Credential Brokering]]).

## Why agent-over-agent breaks at scale

When an LLM acts as the scheduler and supervisor for dozens of concurrent worker agents, four failure modes compound:

- **Non-deterministic control flow.** Retries, backoff, rate-limit handling, and merge-queue ordering become probabilistic guesses instead of guaranteed transitions.
- **Supervisor context rot.** As child status reports pile up, the manager's context fills and compacts, silently forgetting in-flight jobs or re-spawning duplicates.
- **No crash recovery.** If the manager process restarts mid-batch, there is no durable journal of which child jobs already ran or merged.
- **Uncapped coordination loops.** Two agents disagreeing on a review comment can argue all night unless hard code enforces a round limit.

## Moving control flow into a workflow engine

Durable workflow engines—such as **Effect Workflows** (`@effect/workflow` in TypeScript) or [[temporal-agent-workflows|Temporal]]—invert the architecture: deterministic code owns the state machine, retries, timeouts, concurrency limits, and merge gates, while LLM agents sit strictly inside bounded workflow steps.

```mermaid
flowchart TD
  Trigger[Issue or PR event] --> WF[Deterministic workflow engine]
  WF --> Step1[Step 1: Agent plans and edits in isolated sandbox]
  Step1 --> Gate1{Deterministic CI and lint pass?}
  Gate1 -->|no, retries left| Step1
  Gate1 -->|yes| Step2[Step 2: Cross-model review, max 2 rounds]
  Step2 --> Gate2{Reproducible bug found?}
  Gate2 -->|yes, round < 2| Step1
  Gate2 -->|no| Land[Step 3: Single-writer merge queue]
```

## Hierarchical delegation vs deterministic workflows

| Dimension | Hierarchical agent-over-agent | Deterministic workflow engine |
|---|---|---|
| Best fit | Open-ended research, ambiguous decomposition | High-volume PR pipelines, repeatable delivery |
| Control flow | LLM decides next step and retries | Typed state machine enforces transitions and caps |
| Crash recovery | Fragile without external state | Built-in durable execution and replay |
| Cost predictability | Can spiral in supervisor loops | Bounded retries, timeouts, and per-step budgets |
| Failure mode | Silent dropped work or infinite debate | Rigid until you add a new workflow branch |

In practice, high-throughput [[software-factory|software factories]] combine both: use an LLM at the *edges* (scoping an ambiguous problem, writing code, reviewing a diff) and deterministic code in the *spine* (scheduling, sandboxing, verification, retries, and landing to `main`).

> [!important]
> Let LLMs handle ambiguous judgment inside bounded steps, and keep scheduling, retries, round caps, and merge-queue state in deterministic workflow code.

## Sources

- [Why T3 Code moved from agent-over-agent to Effect Workflows at ~7,000 PRs/month (@EffectTS_ / Effect Days 2026)](https://x.com/EffectTS_/status/2137882202717208809)
- [Effect Days 2026 talk: orchestrating AI agents with Effect Workflows (YouTube)](https://www.youtube.com/watch?v=fJNLcpE52qg)
- [Hierarchical agent orchestration architecture with recursive delegation and scoped identity (@dabit3)](https://x.com/dabit3/status/2137937637969125448)
