---
title: Always-On Agents
description: How a tool-calling loop becomes an agent that keeps working after the laptop closes, using durable workflows, sleepable machines, and careful context engineering.
tags: [ai-infra]
date: 2026-10-26
---

An **always-on agent** keeps working after you close your laptop. The basic [[agent-harness|harness]] (a model calling tools in a loop on your machine) dies with the session; an always-on agent runs on a server, has its own computer, and is triggered by events.

## Architecture

- **Thick server, thin client.** The loop runs server-side; the client receives messages through a single tool that talks to the user.
- **Durable workflows over job queues.** The loop runs as a durable workflow, so a crash resumes at the last completed step instead of replaying from the start ([[durable-runs|Durable Runs]]).
- **Sleepable machines.** The working VM is snapshotted and put to sleep between jobs, because keeping one running per user is too expensive. The agent's state lives outside that disposable machine.
- **Cheapest option first.** The agent tries the most reliable, cheapest path before asking the user for input or approval.

## Context engineering

| Technique | Effect |
|---|---|
| Tool search | Only tool names go in every message; schemas are read when needed |
| Helper subagents | Heavy work happens elsewhere; the main conversation stays sparse |
| Stable prefixes | System prompt and tool definitions stay static so the prompt cache hits |
| Compaction while warm | Summarizing while the cache is warm is much cheaper |
| Layered memory | Core facts always present, dated logs, and expiring scratch notes |

A cache miss is treated almost like a bug ([[state-context-and-memory|State, Context, and Memory]]). Open problems include prompt injection from untrusted inputs such as email, when a proactive agent should interrupt, and how to evaluate an agent that runs for a month ([[prompt-injection|Prompt Injection]]).

## Don't block on slow tools

In a normal tool loop, a slow `run()` call blocks the session until it returns, so the agent can't answer anything new. Swap slow calls for `start()` and `stop()`. `start()` returns "Started" at once, and the result comes back later as a new event. The agent keeps talking while the work runs, and can call `stop()` on a command that runs too long.

## Fill the context window like a cache

- **Inline** what the model will likely need soon: the IDs of related objects, the first 50 characters of a message, the message it replies to.
- **Spill** the rest: cut long content and leave a pointer, so the model reads more with a tool call only if it needs to.

Give every trigger, thread and session an ID and inline the IDs of its neighbours. The model can then follow those links hop by hop to recover an old task's context, even after it left the window.

## Keep the computer where it is

Run the agent loop in stateless cloud containers and keep session state in a database, so a sleeping laptop doesn't stop the agent. Leave the work machine where it is too. Copying uncommitted changes, local credentials and intranet access into a cloud sandbox is costly and easy to get wrong. A small daemon on each machine just runs commands and returns results. When an offline machine reconnects, tasks waiting for it start. The catch: if the cloud loop is hijacked, for example by prompt injection, every connected machine is exposed, and credentials must never enter the model's context.

## A watchdog for progress

Many failures are not crashes. The process is alive, but the model loops or drifts from the goal. A separate watchdog session, woken on a schedule, checks infrastructure errors and also asks a model whether each worker is making real progress. Because it is an agent with tools, you can ask it in plain words why something failed.

Two more habits help. Act ahead: start a likely task in the background (reproduce a reported bug, check a calendar clash) and only speak up if it worked. Match each channel: short replies in chat (one tested hard rule is 100 words at most), full write-ups in PRs and email.

> [!important]
> Separate the durable agent service from its disposable working machine, so infrastructure can sleep or be rebuilt without losing the conversation.

For running many tasks at once behind one agent, see [[router-worker-agents|Router and Worker Agents]]. For agents that also set their own goals' tasks and schedules, see [[persistent-agents|Persistent Agents]].

## Shared inbox/outbox and tiered file memory

A lightweight local or single-user always-on agent does not need a distributed message broker to unify interactive chat and scheduled background jobs. A single **SQLite inbox/outbox table** shared by chat adapters (terminal, messaging apps) and cron schedulers gives both paths one ordered queue and prevents concurrent writes from racing.

Pair that queue with a three-file memory layout so the prompt stays small:

- **`instructions.md` (procedural memory):** how the agent should act and which tools to prefer.
- **`notes/<topic>.md` (semantic memory):** durable topic knowledge loaded on demand rather than stuffed into every turn.
- **`index.md` (retrieval map):** a short table of contents pointing to each note file.

A nightly consolidation job (sometimes called a "dreaming" pass) reviews the day's transcripts, merges duplicate facts into `notes/<topic>.md`, updates `index.md`, and prunes stale entries (see [[session-vs-memory|Session vs Memory]]).

## Sources

- [Lecture on how always-on agents work](https://x.com/vikingmute/status/2108905080040923341)
- [Exploring super-agent design](https://x.com/DeepSeekHarness/status/2116857257245987236)
- [Converting a coding harness into an always-on agent with SQLite inbox/outbox and tiered file memory (@0xzdev)](https://x.com/0xzdev/status/2132859366814740500)
