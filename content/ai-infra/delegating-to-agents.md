---
title: Delegating to Agents
description: How to move from supervising one to five agents to trusting many, by investing in verification, constraints, state tracking, and remote execution.
tags: [ai-infra]
date: 2026-10-26
---

Delegating to agents is limited less by how fast they write code than by how much you trust what they produce. The real bottleneck is checking their work.

## Building trust

Running one to five agents means watching each conversation and correcting it. Jumping to a hundred before you trust the output just produces low-quality PRs, regressions, and bugs. Build trust in layers, and put the most effort into the first one:

1. **The codebase itself**: better architecture, stronger types and rules the code always keeps, and clear boundaries. Agents copy existing code and take the shortest path, so make the shortest path the correct one.
2. **Static analysis**: lint, tests, and CI catch problems before review.
3. **Text**: comments, rules, AGENTS.md, and skills, for judgment that cannot be enforced. Use sparingly.
4. **Human review**: the hardest layer to scale.

Every time you correct an agent, ask how to make that correction unnecessary. Agents learn from the code they read, so a repeated mistake should become a check or a change in structure. Before delegating, define how the agent verifies itself: screenshot the page, run the script, capture the performance trace ([[verification|Verification]]).

## Many agents at once

- **Track state.** With many agents, what you need most is each one's status: done, idle, blocked, running. Terminal multiplexers built for agents show it in a sidebar, and some people render dozens of scheduled and webhook-triggered agent tasks as a visual pipeline.
- **Prioritize.** Give each agent a priority, so a finished P1 agent is answered before a P4 one.
- **Run remotely.** Local machines do not scale to hundreds of agents, and a closed laptop or dropped connection kills sessions. Cloud agents give isolated environments and persistent sessions, at the cost of environment and secret setup that can lock you in ([[untrusted-code-sandbox|Untrusted Code Sandbox]]).

## Asking for more

Beyond speed, you can ask for more in three ways: **altitude** (ask for the outcome, such as "keep the apps crash-free", not one crash fix), **depth** (approach the task as a field expert would, touching the underlying data and tools), and **range** (draw on fields the task does not obviously need).

## Outcomes, not tasks

Taken further, altitude makes the outcome the unit of work: a statement of what should stay true at the end, not a one-off goal ([source](https://www.outcomeengineering.systems/)).

| Ask | Example |
|---|---|
| Task | "Fix the bug from this support ticket" |
| Goal | "Build an Android app" |
| Outcome | "Keep an Android version at parity with the iOS app" |

A good outcome carries its own proof, so the system can measure itself against it: "every support ticket caused by a bug ends in a shipped fix and a reply to the customer". How well you write the outcome caps what the system can deliver.

- **Done is a state.** The system owns the outcome as long as you depend on it, watching for changes and keeping it true. The code under it can be rewritten freely.
- **Authority is bound.** An agent that works without being asked needs a written limit on what it may touch, stated next to what you want.
- **People make the judgment calls.** The system should notice when a decision needs a person and ask, instead of asking about everything.

## Reviewing what agents produce

Act like a manager: most managers don't read every line, they have the team review each other and ask for evidence ([source](https://blog.bytebytego.com/p/an-ex-meta-l8s-agentic-engineering)).

- **Review in a fresh context.** A reviewer in the same session that wrote the code assumes its choices were intended.
- **Escalate ambiguous product decisions to a person.** Reviewers are wrong too; auto-fixing every finding drifts into rabbit holes.
- **Demand end-to-end evidence.** Unit tests can all pass while the product is broken. One engineer found bugs in 68% of the changes that went through such a pipeline.
- **Ask for an outcome and say why.** "Rename this variable" finishes in seconds and teaches nothing. "Audit naming in this module against this convention" runs longer and keeps the convention for the rest of the session.

Parallel agents in one directory step on each other. A pool of git worktrees, reused when idle so dependencies and env files are ready and synced to main before each task, removes that setup cost. Showing each agent's status in its terminal tab title tells you at a glance which ones need you ([[agent-terminals|Terminals for Coding Agents]]).

> [!important]
> Scale the number of agents only as fast as verification lets you trust them unattended.

Related: [[software-factory|Software Factory]], [[autonomy-ladder|Autonomy Ladder]], [[agent-skills|Agent Skills]], [[chief-of-staff-agent|Chief-of-Staff Agent]].

## Sources

- [How one engineer learned to delegate to agents](https://x.com/MaiYangAI/status/2111603532210299234)
- [An agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191)
- [Agent automations as a pipeline](https://x.com/Khazix0918/status/2112838884510048647)
- [How to be more ambitious with models](https://x.com/felixrieseberg/status/2110023283169247623)
- [How to be more ambitious: a tutorial for humans with models](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/)
- [An agentic engineering setup, step by step](https://blog.bytebytego.com/p/an-ex-meta-l8s-agentic-engineering)
- [Principles of outcome engineering (post)](https://x.com/dabit3/status/2125675259366195662)
- [Principles of Outcome Engineering](https://www.outcomeengineering.systems/)
