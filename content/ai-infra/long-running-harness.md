---
title: Long-Running Agent Harness
description: External state, sprint contracts, independent evaluators, and progress checkpoints that let agents finish work lasting hours or days.
tags: [ai-infra]
date: 2026-12-24
---

A **long-running agent harness** is the software structure around an AI model that lets it finish multi-hour or multi-day jobs reliably. It stores progress outside the model's **context window** (the finite prompt memory of one chat session), writes down clear acceptance rules, checks results with an independent evaluator, and leaves recovery notes so any fresh session can pick up cleanly.

**Concrete example.** Suppose an agent is migrating 40 API endpoints over two days. If it relies only on chat history, early decisions get cut off by **compaction** (summarizing old turns to stay under token limits) and the agent repeats finished work or breaks earlier endpoints. With a long-running harness, the goal, checklist, and test evidence live in files or a database outside the chat.

[[agent-harness|Agent Harness]] covers the single-session loop. [[durable-runs|Durable Runs]] covers crash recovery per step. This page covers the multi-hour and multi-day layer above both.

```mermaid
flowchart LR
  Intent[human goal] --> CP[(external control plane)]
  CP --> Planner
  Planner -->|spec + criteria| Generator
  Generator -->|sprint contract| Evaluator
  Evaluator -->|challenges criteria| Generator
  Generator -->|implements + writes evidence| App[artifacts and repo]
  Evaluator -->|verifies running app| CP
```

## Externalize state outside the context window

Memory kept only inside a conversation decays as turns pile up and compaction runs. Move durable facts into files or a database the agent reads and writes on every turn: a structured `memory/` directory instead of one growing prompt file ([writing loops, not prompts](https://x.com/huxlab/status/2106027067527901393)).

For 24/7 work across many sessions, separate the **control plane** (the database that tracks goals, tasks, and who owns them) from the model runtime. Store goals, accepted requirements, decisions, ownership, **leases** (time-limited locks so only one worker edits a task at a time), and evidence in durable state—SQLite for a single machine, or PostgreSQL with compare-and-swap leases for teams.

In one open-source control plane, two real runs lasted 220.7 hours and 272.9 hours across execution, idle waits, human decisions, and resumes without losing the goal or next step ([LoopX](https://github.com/huangruiteng/loopx); [LoopX long-horizon runs](https://x.com/huangruiteng/status/2083904257494024425)).

## Planner, generator, evaluator

Three roles split long coding or build jobs:

- The **planner** turns a short request into a spec and smaller chunks.
- The **generator** builds against that plan.
- The **evaluator** tests the running output and reports concrete failures. A model reviewing its own work out of the box is too lenient, so keep the evaluator separate and blind to the generator's reasoning.

Before writing code, the generator and evaluator agree on a **sprint contract**: what will be built and how success will be checked. A good contract spells out visible behavior, data and permission rules, performance limits, regression tests, and real browser or integration checks.

## Design the pre-run contract for tomorrow's session

Before starting a long task, wire three outputs into the execution layer so a crash or overnight pause never wastes work ([reusable long-task harness setup](https://x.com/hayatomaruu/status/2113719510985269442)):

- **An openable result:** a concrete artifact (branch, PR, report, build) a human can inspect directly.
- **Inspectable evidence:** test logs, screenshots, traces, or diffs attached to the task, not prose claims.
- **A recovery note:** current state, open blockers, and exact next command written so a brand-new session can resume in one step.

A clean goal runner (`/goal`) enforces six pieces together: explicit acceptance criteria, a completion check, persisted state, error fallbacks, [[agent-budgets|budget caps]], and compaction that keeps the goal pinned without breaking prompt-cache prefixes ([goal runner design](https://x.com/LinearUncle/status/2103689404133089484)).

## Async schedules, heartbeats, and human gates

Stop babysitting synchronous turns. Give each task one thread, run asynchronously on schedules and heartbeats, and check progress on events ([working with agents asynchronously](https://x.com/Xudong07452910/status/2114660306706370961)).

In a multi-agent workflow, the agent that opens a pull request owns it until merge, while a periodic watchdog nudges stuck PRs. Humans keep ownership of high-stakes calls: authentication, billing, releases, and external replies, surfaced as explicit decisions with a recommendation ([sandboxed factory workflow](https://x.com/pranshgupta54/status/2117232219886678236)).

| Harness layer | Gives agents | Without it |
|---|---|---|
| External state store | Continuity across 50–200+ hours | Goal drift after compaction or restart |
| Sprint contract | A checkable "done" | Fuzzy completion, early stops |
| Independent evaluator | Real failure reports | Self-review rationalizes gaps |
| Recovery note + evidence | Instant fresh-session resume | Rediscovery on every restart |

> [!important]
> Long runs fail when "done" stays fuzzy or lives only in chat history. Externalize goals and evidence, write the acceptance contract before the work, and let a separate checker verify it.

Related: [[persistent-agents|Persistent Agents]], [[always-on-agents|Always-On Agents]], [[agent-skills|Agent Skills]], [[verification|Verification]].

## Separate the harness floor from the loop

Long runs stall when static configuration and loop logic blur together. Keep the seven static repository pieces—instructions, permissions, hooks, subagents, skills, MCP config, and state files—as the **harness floor**, and run the five-step **loop** on top (goal, action, check, memory write, continue or stop) ([Loop and harness engineering](https://x.com/ArchiveExplorer/status/2071192832455430283)).

Before starting any multi-hour job, require three outputs upfront: a result you can open, evidence you can inspect, and saved progress to continue tomorrow ([reusable harness setup](https://x.com/hayatomaruu/status/2113719510985269442)). See [[agent-infra-and-harnesses|Agent Infrastructure and Harnesses]] for the full runtime map.

## Sources

- [Harness engineering](https://openai.com/index/harness-engineering/)
- [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- [LoopX durable control plane](https://github.com/huangruiteng/loopx)
- [LoopX 200+ hour trajectories](https://x.com/huangruiteng/status/2083904257494024425)
- [Reusable long-task harness setup](https://x.com/hayatomaruu/status/2113719510985269442)
- [Writing loops, not prompts](https://x.com/huxlab/status/2106027067527901393)
- [Goal runner design criteria](https://x.com/LinearUncle/status/2103689404133089484)
- [Async agent schedules and heartbeats](https://x.com/Xudong07452910/status/2114660306706370961)
- [Sandboxed factory ownership and human gates](https://x.com/pranshgupta54/status/2117232219886678236)
- [Control plane, workers, and CLI adapters](https://x.com/AdrianPunk115/status/2096411560864346386)
- [Specialist agents and handoffs](https://x.com/0xMortyx/status/2111869526308511982)
- [Loop and harness engineering: 7 files, 5 steps](https://x.com/ArchiveExplorer/status/2071192832455430283)
- [Reusable harness engineering setup](https://x.com/hayatomaruu/status/2113719510985269442)
