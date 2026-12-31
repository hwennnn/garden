---
title: Coding Agents Across a Team
description: How small teams organize specialist agents, leader coordinators, shared skills, cost discipline and weekly self-improvement without drowning in bot sprawl.
tags: [ai-infra]
date: 2026-12-24
---

A **team agent setup** coordinates multiple background (**always-on**) and task-specific (**on-demand**) coding agents across one codebase so a small team can run dozens to hundreds of tasks in parallel. Think of it like an engineering team where one coordinator assigns tickets, separate workers open **pull requests (PRs)**—proposed code changes for review—and automated checks guard the main branch. One six-person team using this shape merged almost 1,000 pull requests in two weeks ([source](https://x.com/smerftv/status/2124529821401452740)), and another engineer scaled from 15 to 200+ concurrent cloud runs using just six persistent bots ([source](https://x.com/distortgeekin/status/2108897917729738810)).

## Few strong bots beat many narrow ones

A common mistake is creating a new bot every time the first one fails. In practice, a small team of well-scoped specialists is easier to manage and far cheaper to run ([source](https://x.com/poteto/status/2116576229319233596), [source](https://x.com/slash1sol/status/2117970647615750221)):

- **Domain-owning engineers + one ops coordinator.** One proven layout uses five engineer agents (each owning a domain) plus one operations agent that writes zero code, runs a scheduled 5 a.m. standup across the team, and delivers one prioritized morning board ([source](https://x.com/distortgeekin/status/2108897917729738810)).
- **One leader per person.** Each engineer runs a leader agent that splits work, dispatches task sessions and subagents, and talks to the human one topic at a time with short PR links and diagrams ([source](https://x.com/smerftv/status/2124617060525183279)).
- **Shared skills and agent mailbox.** Teammates share one plugin with identical skills, rules and connectors, plus a mailbox so agents coordinate directly instead of humans copy-pasting chat outputs.

```mermaid
flowchart TD
  P[person] <--> L[leader / ops agent]
  L --> W1[domain agent 1]
  L --> W2[domain agent 2]
  W1 --> S1[cloud workers]
  M[(shared mailbox & skills repo)] <--> L
  M <--> W1
  M <--> W2
```

## Onboarding and automating workflows

Treat a new agent like a new intern: explain your role and goals, then ask it what manual copy-paste steps it can take over ([source](https://x.com/poteto/status/2116576229319233596)). Good automation separates two parts: the **goal** (what you want at the end) and the **process** (steps, watchouts, tools and how you verify the output) ([source](https://x.com/poteto/status/2123159537016533493)).

- Give agents their own accounts and scoped credentials for clean separation.
- Have agents turn repeated instructions into reusable skills saved in a git repo so behavior stays consistent across long sessions.
- Use voice brain-dumps to transfer context quickly, then end with "restate this in your own words" to confirm alignment before work starts ([source](https://x.com/poteto/status/2116576229319233596)).

## Cost, grading and review rules

- **Shared chat history is the bill.** Every turn rereads conversation history, so keep coordinator threads lean and push heavy work to fresh subagents ([source](https://x.com/slash1sol/status/2117970647615750221)).
- **No agent grades its own work.** Separate the author from the reviewer and require runnable proof before a PR leaves draft ([[ai-code-review-pipeline|AI Code Review Pipeline]]).
- **Scheduled routines run without you.** Put recurring standups, triage and checks on a clock, and cap PR review at three automated rounds before escalating.

## What still hurts and weekly cleanup

Even strong setups hit four recurring friction points: CI queues when agents push faster than runners finish, stuck loops when a definition of done is vague, human review fatigue, and codebase mess. Because dead code and bad abstractions slow every future agent run, teams pair weekend cleanup with a recurring **improver** agent that scans recurring team mistakes each week and turns them into permanent rules or checks ([source](https://x.com/smerftv/status/2124530502711284209), [source](https://x.com/0xRafy/status/2134811931118620873)).

> [!important]
> Scale by adding domain ownership, shared skills and deterministic checks — not by multiplying overlapping bots.

Related: [[chief-of-staff-agent|Chief-of-Staff Agent]], [[router-worker-agents|Router and Worker Agents]], [[mixed-model-agent-teams|Mixed-Model Agent Teams]], [[software-factory|Software Factory]], [[self-improving-agent-loops|Self-Improving Agent Loops]].

## Sources

- [I merged almost 1,000 pull requests in the last 2 weeks (thread)](https://x.com/smerftv/status/2124529821401452740)
- [How the leader agent works](https://x.com/smerftv/status/2124617060525183279)
- [How the orchestrator catches loops](https://x.com/smerftv/status/2124618636811997437)
- [How to build your first AI team: six bots running 200+ agents](https://x.com/distortgeekin/status/2108897917729738810)
- [Short guide to creating high-quality bots and managing a team](https://x.com/poteto/status/2116576229319233596)
- [Automate anything: goal plus process](https://x.com/poteto/status/2123159537016533493)
- [Multi-bot team formulas: shared history cost, independent grading and routines](https://x.com/slash1sol/status/2117970647615750221)
- [Weekly Improver pattern for multi-agent teams](https://x.com/0xRafy/status/2134811931118620873)
