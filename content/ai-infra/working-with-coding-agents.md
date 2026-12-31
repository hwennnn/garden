---
title: Working with Coding Agents
description: Day-to-day habits for coding agents, such as asking for outcomes, letting the agent see the whole delivery cycle, demanding proof, and working asynchronously.
tags: [ai-infra]
date: 2026-10-27
---

Working well with a coding agent is mostly about giving it reach and asking for evidence, not steering every step. The habits below are one experienced user's working style, not settled rules.

## Ask for the what, not the how

Describe the result you want, not the steps you'd take. "Make the bytecode compiler and VM as fast as you can, and don't stop until it's 2x faster" often beats a step-by-step plan. Use the strongest model you have. A model that is wrong 10% of the time doesn't tell you which 10%, so you pay for retries.

## Aim high, then demand checks

Prompts can be bolder than feels reasonable, as long as the result is easy to check. Some examples:

> [!quote]
> - make this 100x faster
> - delete half the codebase without breaking anything
> - turn every bug we've ever fixed into a property test
> - find all implicit invariants, formally prove them or find counterexamples

Another trick tells the agent a big win already exists. The prompt says a strong engineer friend found "like a 10x improvement in runtime speed" and you can't find it. Asked this way, the agent came back saying it couldn't find 10x but had made the code six times faster, on a codebase thought to have no room left. The lesson is to set a problem rather than a narrow task:

> [!quote]
> If you ask people to do a particular thing you will hopefully likely get it. But if you tell them to solve a problem and let them do... you might get something that you just could never possibly have imagined.

A stricter version asks the agent to act like a formal reviewer. It rebuilds the problem from observable behavior, finds the smallest structure that still meets the contract, and treats the current code as a hypothesis rather than the truth. The prompt then lists what the answer must contain: definitions, assumptions, formal statements, proofs or minimal counterexamples, reproducible experiments and citations. The deliverable is a spec, falsifiable hypotheses, proofs, a complexity analysis, a verification strategy and an implementation derived from all that ([[formal-verification|Formal Verification]]).

## Let it see everything you see

What cut down hallucinations was tool calls, because they let an agent touch reality. If an agent can't see something, it makes it up. So let it run what it builds end to end, read production logs, deploy, watch the rollout, flip feature flags and triage bug reports. Remote machines make this easier than a laptop, where several agents testing end to end fight over local resources.

```mermaid
flowchart LR
  Build[build] --> Run[run end to end]
  Run --> Deploy[deploy and watch rollout]
  Deploy --> Logs[read production logs]
  Logs --> Bugs[triage bug reports]
  Bugs --> Build
```

## Let it build tools to iterate

Don't iterate by hand ("try this... no, try that"). Ask for "20 variations and a little page that lets me combine and test them", or "four theories on why this is slow, then check all four". The same idea tests your agent setup: spawn five blind agents, split into a control group and a group given an AGENTS.md file or a skill, and see whether the knowledge actually gets used ([[evaluation|Evaluation]]).

## Ask for proof

Agents are good at producing evidence: end-to-end walkthroughs, demo videos, before-and-after numbers. Ask for it, and say in your AGENTS.md what does *not* count as evidence ([[verification|Verification]]).

## Don't wait on the agent

Give agents bigger tasks and group your input instead of chatting back and forth. Schedules and wake-ups ("check the logs in 2 hours", "tell me once this is live") make this work ([[always-on-agents|Always-On Agents]]). Don't manage context by hand either. Compaction handles long threads, so keep one thread per task, whether it runs 3 messages or thousands.

## What to review

Review the few files with a high blast radius, such as a handful of central modules and database migrations. Elsewhere, ask whether it works, whether you understand it at the level of boxes and arrows, whether the agent tested it end to end, and whether you could change it in a month ([[code-review|Code Review]]).

> [!important]
> Anything you can see, the agent should see too, and anything it claims, it should prove.

Related: [[delegating-to-agents|Delegating to Agents]], [[agent-friendly-codebase|Agent-Friendly Codebase]].

Related: [[coding-agent-environments|Coding Agent Dev Environments]], [[coding-agent-workflows|Coding Agent Workflows]], [[coding-agent-setup-and-permissions|Coding Agent Setup, Config, and Permissions]], [[paths/coding-agents-and-environments|Working with Coding Agents Roadmap]].

## Surface unstated design decisions

Every prompt leaves dozens of small taste and architecture choices unspecified—error types, retry behavior, naming, data layout. Left alone, an agent picks silently and buries those choices across a 600-line diff.

Add one instruction to your task prompt: ask the agent to keep a running list of every taste and design decision it encountered that was not in your prompt, and output that list at the end alongside the other options it considered. Reviewing five explicit decisions takes thirty seconds and catches silent drift before you read the diff.

## Sources

- [How I work with agents](https://x.com/thorstenball/status/2114386050638336082)
- [A reader's summary of the same list](https://x.com/Xudong07452910/status/2114660306706370961)
- [Your prompts should feel a little delusional](https://x.com/poteto/status/2126754224843473374)
- [A formal-methods prompt for agents](https://x.com/infinterenders/status/2126834177605845422)
- [Insufficiently ambitious prompting](https://x.com/davidsenra/status/2132138745126363163)
- [Prompting agents to list unstated taste and design decisions (@trq212)](https://x.com/trq212/status/2136923689232855137)
