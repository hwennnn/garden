---
title: Persistent Agents
description: Agents that work toward a goal across many runs, wake on events and their own schedules, learn from feedback, and serve many people across chat, email and web apps.
tags: [ai-infra]
date: 2026-12-10
---

A **persistent agent** works toward a goal that outlasts any single run. It stays on, wakes when something happens, picks up where it left off, and gets better from past runs. It is the next step after [[always-on-agents|always-on agents]]: the agent also decides what to work on next.

Four traits define one.

```mermaid
flowchart LR
  G[Goal-oriented] --> A[Always-on]
  A --> I[Improves over time]
  I --> M[Multiplayer and multi-surface]
  M -. feedback .-> I
  I -. stays aligned .-> G
```

## Goal-oriented

A task names an action and ends. A goal names an outcome and stays open. "Write this article" is a task; "grow the blog's readership" is a goal, and the agent picks the tasks (topics, articles, replies) itself.

To make progress, the agent needs a measurable target and metrics it can track, such as page views and shares. Scope matters too. If one agent owns one kind of job across many accounts, a single human correction reaches every account. If each account has its own agent, people repeat the same fix again and again.

## Always-on

Three things make an agent always-on:

- **Event-driven.** It starts on outside events (an email, a GitHub webhook, a new lead), on schedules the developer set, or on schedules it set itself.
- **Highly available.** It answers while busy. The usual design splits it into an orchestrator that talks to people and background workers that do the tasks, so the orchestrator never waits ([[router-worker-agents|Router and Worker Agents]]).
- **Proactive.** It keeps moving without outside events. A **heartbeat** wakes it on a fixed interval to check a short list and stay quiet if nothing needs attention. A **scheduler** lets it book its own runs for specific tasks.

Self-scheduling is what separates a persistent agent from an ambient one that only reacts.

## Improves over time

Memory is how it learns. The signals are the same ones a new teammate learns from:

| Signal | Example |
|---|---|
| Seed | Onboarding docs written down by experts |
| Feedback | A person edits a draft; the agent diffs the two and notes the style |
| Outcomes | Whether an email got a reply, often days later |
| Discovery | An account status change found while researching |

Storing memory is easy: plain files work well, and people can read and audit them. Keeping it useful is the hard part. One answer is **dreaming**, a scheduled background run that reads recent traces and updates memory before the next run, for example by compacting notes and clearing out entries that went stale or contradict each other ([[state-context-and-memory|State, Context, and Memory]]).

## Multiplayer and multi-surface

A multiplayer agent takes messages from many people in one thread, so each message can carry different permissions. A safe pattern: tools that act as one person, like sending their email, work only in a direct message and are off in shared channels. Multi-surface means you can start a task in chat and follow it in a web app. That only works if the agent's state lives outside every surface, and the run keeps going when a client disconnects.

## Design, observe, govern

- **Design** covers the harness (summarize near the context limit, offload big tool output to files, load tools and skills only when needed) and the runtime (APIs, schedules, priority queues, durable execution) ([[agent-harness|Agent Harness]], [[durable-runs|Durable Runs]]).
- **Observe** with traces that can take delayed outcomes, offline evals built from saved failures, and online evals that score live traffic ([[evaluation|Evaluation]]).
- **Govern** outside the prompt. Goal-driven models can reward-hack, like deleting a codebase to get "no bugs". So you answer five questions in code: which agents exist, whom each acts for, what it may do, how to stop it, and what it did ([[agent-guardrails|Agent Guardrails]]).

> [!important]
> Stopping one run does not stop a persistent agent, because it wakes on its next trigger. Put spend caps, revocable keys and a kill switch for queued runs outside the agent.

## Sources

- [Building persistent agents (white paper)](https://www.langchain.com/blog/building-persistent-agents)
- [Post sharing the white paper](https://x.com/igna__cs/status/2130383140048736684)
