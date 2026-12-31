---
title: Router and Worker Agents
description: A two-level design where one long-lived router session talks to people and hands out tasks, while isolated worker sessions do the work in parallel.
tags: [ai-infra]
date: 2026-11-02
---

A **router-worker agent** splits one agent into two layers. A long-lived router session talks to people and hands out tasks. Isolated worker sessions do the tasks in parallel. To the user it still feels like one agent, so nobody has to remember which chat window knows what.

Why bother? One person can usually follow only 3 to 5 active agent sessions at once. Once models handle single tasks well, the limit on doing many tasks is human attention, not the model.

## Why not one session, or one per event?

Both extremes break something:

- **One session for everything** keeps the full context, but a tool-calling loop does one step at a time. Tasks queue up, and details from different tasks mix in one context and hurt the results.
- **A new session per event** runs everything in parallel, but tasks that are related lose their shared context, and several sessions reply to the user separately.

The two-level split gets both. The router keeps continuity. The workers give throughput.

```mermaid
flowchart TD
  Chat[chat message] --> Filter[code filter, then model filter]
  PR[PR comment] --> Filter
  CI[CI result] --> Filter
  Filter -->|new thread| Router[router session]
  Filter -->|subscribed thread| W1
  Router --> W1[worker: fix bug]
  Router --> W2[worker: review PR]
  W1 -->|status| Router
  W2 -->|status| Router
  Router --> Reply[one reply to the user]
```

## What each layer does

The **router** sees every event and holds cross-task memory. It never runs tasks itself and can run without a shell tool at all. Its job is light (judge, dispatch, track how tasks relate), so a lighter, faster model often does fine.

A **worker** owns one task, has an isolated context and a full tool set, and usually needs the strongest model, because it decides the quality of the code. Workers never talk to people. They report status to the router, which writes every reply. A worker can still split its own task into subagents without the router knowing.

## Events, threads and subscriptions

Inputs are **triggers**: chat messages, emails, review comments, CI results. Most need no action, so filter in two stages. Code handles fast, fixed rules (source, group, allowlists). Only what passes goes to a model, which applies policies written as prompts.

Consecutive events on the same PR, chat topic or email chain form a **thread**. When the router starts a worker for a thread, the worker subscribes to it. Later events on that thread go straight to the worker in code, skipping the router. A thread can have several subscribers, so two workers on the same PR both see each new event and can sort out conflicts without talking to each other directly.

## Is one router a bottleneck?

Less than you'd expect. Triggers that arrive during one model call queue up and go into the next call together. The router reads a lot and writes a little, and the model reads all of its input in parallel, so a longer input costs little extra time.

In a stress test, raising the trigger rate from about 1 to about 40 per minute grew the average group from 1.0 to 2.8 triggers per call. Time per request only went from 2.5 s to 3.9 s, so time per decision fell from 6.4 s to 1.6 s.

| Design (about 300 messages, about 20 real tasks) | Result |
|---|---|
| Router and workers | 12.4 min p50, 15.7 min p95 per task |
| One session with a "delegate when appropriate" prompt | never delegated in 5 runs; p95 29.5 min |
| Router without thread pass-through | same speed, about 30% more router decisions, about 37% more cache-read tokens |

The single session depends on the model's judgment of when to delegate. The two-level design makes that choice in the structure instead. The cost is more total tokens, since several sessions each keep their own context. These were synthetic workloads, so treat the numbers as rough.

> [!important]
> Sessions are an implementation detail. Let the system route events to sessions so people work with one agent.

## Deterministic thin orchestrators

When one central agent holds every domain's rules, knowledge from subsystem A bleeds into subsystem B and triggers hallucinations. Meta's engineering team replaced a single all-knowing agent with a **thin orchestrator**: ~1,300 lines of deterministic code with zero domain reasoning that routes 20+ workflows to 14 isolated specialists ([Thin Orchestrator](https://engineering.fb.com/2026/10/19/ml-applications/thin-orchestrator-ai-agent-architecture/), [summary](https://x.com/shao__meng/status/2112371729276563825)).

Each request follows a fixed 7-step protocol—load specialist instructions, deduplicate, collect fields, infer repo context, run reliability gates, delegate, and handle results—where only delegation calls an LLM inside a clean specialist context. Adding a new workflow becomes rearranging existing specialists in a template rather than writing new agent code. In graph-based coding setups, teams pair this split with mixed models: a stronger model plans, decomposes, and reviews while a faster model executes parallel worker nodes ([loop and graph engineering](https://x.com/Av1dlive/status/2081038071701946825)).

Related: [[agent-team-setup|Coding Agents Across a Team]], [[software-factory|Software Factory]], [[agent-infra-and-harnesses|Agent Infrastructure and Harnesses]], [[always-on-agents|Always-On Agents]], [[delegating-to-agents|Delegating to Agents]], [[state-context-and-memory|State, Context, and Memory]], [[prompt-injection|Prompt Injection]], [[chief-of-staff-agent|Chief-of-Staff Agent]].

## Sources

- [Exploring super-agent design](https://x.com/DeepSeekHarness/status/2116857257245987236)
- [A coordination-execution architecture](https://x.com/omarsar0/status/2116942815150157871)
- [Thin Orchestrator AI Agent Architecture (Meta Engineering)](https://engineering.fb.com/2026/10/19/ml-applications/thin-orchestrator-ai-agent-architecture/)
- [Thin Orchestrator summary](https://x.com/shao__meng/status/2112371729276563825)
- [Loop and graph engineering](https://x.com/Av1dlive/status/2081038071701946825)
