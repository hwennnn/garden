---
title: Chief-of-Staff Agent
description: A long-running orchestrator agent that oversees specialist leads, delegates all real work to fresh subagents, and keeps team memory in a durable external brain.
tags: [ai-infra]
date: 2026-12-24
---

A **chief-of-staff agent** is one long-running coordinator that owns a goal or oversees a small team of domain lead agents while doing almost no execution itself. It hands tasks to fresh subagents, keeps durable knowledge in an external wiki or workspace, and funnels human decisions into a single prioritized queue.

Picture a lead who receives five requests in chat: instead of doing all five in one thread, the coordinator spins up five fresh **subagents** (short-lived child agents with clean context), collects their results, and asks you only for final approvals. This solves two problems at once: long sessions fill their **context window** (the maximum text a model can read at once) and lose details during **compaction** (summarizing old turns), and **ephemeral** (temporary) worker machines can be wiped at any time. Keeping the main coordinator lightweight is the core difference between an always-on agent and a single-task session ([source](https://x.com/vikingmute/status/2108905080040923341)).

## Two tracks and lead agents

A chief-of-staff thinks on two tracks: **tactical** (getting today's work finished) and **strategic** (improving the tools, rules and schedules so the next task runs smoother).

At larger scope, it sits above one always-on **lead agent** per focus area. Each lead manages its own subagents to write code, test it and chase reviews, while every item needing a human call flows into one prioritized review queue with screenshots or video demos that the human clears in short bursts ([source](https://x.com/brian_armstrong/status/2119112609223827547)).

## Work goes to fresh subagents

All real work runs in fresh background subagents so the coordinator's context stays clean:

- Messages both ways pass short **context pointers** (commits, issue links, wiki pages) rather than pasting raw logs.
- On roughly one in five sessions — starting with failures — it runs a short retro and turns the fix into an environment improvement.
- Large tasks flow through a spec, then tickets, then implementation.

```mermaid
flowchart LR
  You[you: prioritized review queue] <--> CoS[chief-of-staff]
  CoS -->|task + pointers| L1[lead / subagent: domain A]
  CoS -->|task + pointers| L2[lead / subagent: domain B]
  L1 --> Brain[(shared durable brain: wiki / DB)]
  L2 --> Brain
  Brain --> CoS
```

## A shared durable brain

Anything living only in a chat window or local sandbox disappears on compaction or reset. Durable memory belongs outside the agent in either a dated markdown wiki ([mattpocock/skills](https://github.com/mattpocock/skills/blob/5ae481693d13b37d4d2c2c92d0b66d299c93e695/skills/in-progress/chief-of-staff/SKILL.md)) or a structured shared workspace such as a Notion hierarchy: one top page, one section per domain, and one page plus databases per specialist agent ([source](https://x.com/ducksays/status/2117609183382057328)).

Because every specialist writes into the same external structure, the chief-of-staff can read any agent's notes and route follow-up tasks without the human explaining context twice.

Three operations keep the memory healthy: **Ingest** updates pages touched by new facts, **Query** reads the index before a decision, and **Lint** scans for contradictions, orphans and stale claims on a schedule. Mark code claims with dates and commit SHAs, adding new dated claims that supersede old ones instead of pretending the wiki is always live ([source](https://x.com/uehaj/status/2117595481346015405)).

## Improving the environment

Before starting a task, the coordinator asks how to build a **pit of success** for its workers: narrow APIs, lint rules that enforce correctness, readable dev logs, a test database and a browser for visual proof. Drift from conventions gets fixed before feature work continues.

> [!important]
> Keep the coordinator's context for decisions and routing. Push execution to fresh subagents and push memory to a shared durable store.

Related: [[agent-team-setup|Coding Agents Across a Team]], [[router-worker-agents|Router and Worker Agents]], [[delegating-to-agents|Delegating to Agents]], [[state-context-and-memory|State Context and Memory]].

## Sources

- [chief-of-staff skill (mattpocock/skills)](https://github.com/mattpocock/skills/blob/5ae481693d13b37d4d2c2c92d0b66d299c93e695/skills/in-progress/chief-of-staff/SKILL.md)
- [A walkthrough of the chief-of-staff skill (Japanese)](https://x.com/uehaj/status/2117595481346015405)
- [Shared durable brain in Notion for multi-agent teams](https://x.com/ducksays/status/2117609183382057328)
- [Always-on lead agents, chief-of-staff and a single prioritized review queue](https://x.com/brian_armstrong/status/2119112609223827547)
- [Always-on vs normal agents and lightweight coordinator context (Stanford CS146S notes)](https://x.com/vikingmute/status/2108905080040923341)
