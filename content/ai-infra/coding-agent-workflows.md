---
title: Coding Agent Workflows
description: "A beginner-friendly guide to repeatable coding-agent workflows: plan-then-execute, Git worktrees for parallel sessions, cross-family review loops, structured handoffs, and controlling subagent token burn."
tags: [ai-infra, coding-agents]
date: 2026-12-24
---

A **coding agent workflow** is a repeatable sequence of steps for turning an idea into tested, merged code. Without a workflow, it is easy to let an agent edit 20 files in the wrong direction, overwrite another agent's branch, or burn through your token budget in minutes.

**Small concrete example:** Suppose you want to add CSV export to a web app. Instead of typing "add CSV export" and hoping for the best, you ask the agent to write a 10-line plan and ask clarifying questions first (delimiter? streaming or in-memory?). Once you agree, it builds the feature in its own Git folder, runs the test suite, and hands the diff to a different AI model to catch bugs before you ever review it.

```mermaid
flowchart LR
  Spec[Clarify & Plan] --> WT[Isolated Git Worktree]
  WT --> Build[Implement + Run Tests]
  Build --> Rev[Cross-Family Review: max 3 rounds]
  Rev -->|fixes needed| Build
  Rev -->|verified| Lock[Push Lock & Merge]
```

## 1. Plan-then-execute and clarifying questions

Jumping straight into code lets the model silently choose architecture and edge-case rules you might hate later. Two simple habits prevent wasted runs:

- **Plan mode first**: tell the agent to read the codebase and write a short plan before editing any file, then use tests to verify its own work ([Cal Rueb Claude Code workshop](https://x.com/KKaWSB/status/2044923528009642149)).
- **Clarifying Q&A before building**: run a short questioning step (often packaged as an `ask-then-build` or `grill-me` prompt) where the agent asks about one design choice at a time with concrete options ([agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191), [voice-to-app build loop](https://x.com/nutlope/status/2114445139800461618)). Keep product judgment with the human and hand implementation to the agent.

## 2. Parallel sessions and Git worktrees

Start **one fresh thread per task** instead of reusing a long chat across unrelated features ([Thorsten Ball checklist](https://x.com/Xudong07452910/status/2114660306706370961)). On a tiny project where you change one thing at a time, staying on a single branch is faster.

Once you run two or more agents at once on the same repo, they will overwrite each other's files if they share a folder. A **Git worktree** solves this: it checks out a second branch of the same repository into a separate folder on disk, sharing the Git history while keeping working files completely isolated ([agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191), [multi-agent T3 Code guide](https://x.com/0xMovez/status/2124889339444297905)):

```bash
git fetch origin
git worktree add ../wt-feature-a -b feature-a origin/main
git worktree add ../wt-feature-b -b feature-b origin/main
```

When 10+ parallel agents finish around the same time, serialize the final merge-test-push step behind a single **push lock** (an OS-level file lock so only one agent pushes at a time) to stop branches from racing on `main` ([agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191)).

## 3. Cross-family review loops

A **cross-family review** means having a model from a *different* provider or model family review the diff (for example, one model family writes the patch and another checks it). A model reviewing its own code often shares the same blind spots that produced the bug.

You can also run focused review personas — security, performance, maintainability, and minimal-diff checks that flag over-engineering ([multi-agent T3 Code guide](https://x.com/0xMovez/status/2124889339444297905), [full agentic setup](https://x.com/jamonholmgren/status/2076001786700394610), [minimal-diff pre-commit review](https://x.com/bil0090/status/2094138519836885444)).

Follow two rules so review loops do not waste time:

1. **Skip heavy review on tiny changes**: a typo fix or small CSS tweak does not need a multi-model review pass.
2. **Cap review at 2–3 rounds**: never ask a model recursively to "find the 5 biggest bugs" on clean code — it will invent fake problems to obey your prompt ([agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191)). If a diff still fails after three rounds, hand it to a human ([multi-agent T3 Code guide](https://x.com/0xMovez/status/2124889339444297905)).

## 4. Structured handoffs and portable context

When you delegate a task to a background agent or hand off half-finished work, make the brief self-contained:

- **Command-based handoff briefs**: include five clear fields — goal, context, **done when** (an actual command like `pytest tests/csv_test.py`, never a vague opinion), do-not boundaries, and expected output ([multi-agent T3 Code guide](https://x.com/0xMovez/status/2124889339444297905)).
- **Session worksheets and archives**: ask the agent to keep a short progress note and commit it with the branch ([full agentic setup](https://x.com/jamonholmgren/status/2076001786700394610)), or use a local session archive so a second agent can read the prior transcript and continue ([AgentsView](https://x.com/LinearUncle/status/2093530915037487313)).
- **Queue follow-ups and run async**: pre-send the next steps ("implement the plan", "run cross-model review", "fix findings") and check back on a schedule instead of watching tokens stream line by line ([Thorsten Ball checklist](https://x.com/Xudong07452910/status/2114660306706370961), [agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191)).

## 5. Controlling subagents and compaction stalls

A **subagent** is a child agent spawned by your main agent to handle a side task, and **compaction** is the step where a harness shrinks a full conversation history so it fits back inside the model's context window.

Unrestricted defaults can burn rate limits fast by expanding context windows and spawning many subagents automatically. Set explicit context and compaction caps, tell the agent in `AGENTS.md` to spawn subagents only when they isolate noisy work, and pass `fork_turns="none"` when a child does not need the parent's full chat history ([controlling context and subagent burn](https://x.com/PraveenPerera/status/2075636184357757276), [Codex multi-agent config](https://x.com/pedronauck/status/2083594702620631231)). For terminal-heavy sessions, scoring-based pruning plugins drop noisy log lines in milliseconds instead of stalling for 10 seconds to write an LLM summary ([instant compaction via JEV scoring](https://x.com/SUOHA_AI/status/2100780634734002230)).

> [!important]
> Write every handoff's "done when" as a command the agent can run and verify, not a vague quality judgment.

Related: [[working-with-coding-agents|Working with Coding Agents]], [[parallel-agent-patterns|Parallel Agent Patterns]], [[coding-agent-setup-and-permissions|Coding Agent Setup, Config, and Permissions]], [[delegating-to-agents|Delegating to Agents]].

## Sources

- [Multi-agent team setup in T3 Code](https://x.com/0xMovez/status/2124889339444297905)
- [Thorsten Ball's checklist for working with coding agents](https://x.com/Xudong07452910/status/2114660306706370961)
- [Agentic Engineering Setup (after 2,000+ hours)](https://x.com/DavidOndrej1/status/2094424967345496191)
- [Full agentic coding setup (AGENTS.md router, worksheets, cross-agent review)](https://x.com/jamonholmgren/status/2076001786700394610)
- [Cal Rueb's Claude Code workshop: CLAUDE.md, plan mode, TDD](https://x.com/KKaWSB/status/2044923528009642149)
- [AgentsView: local session search and cross-agent handoff](https://x.com/LinearUncle/status/2093530915037487313)
- [Voice-driven build loop with grill-me clarifying questions](https://x.com/nutlope/status/2114445139800461618)
- [Pre-commit minimal-diff review hook](https://x.com/bil0090/status/2094138519836885444)
- [Controlling context limits and subagent token burn](https://x.com/PraveenPerera/status/2075636184357757276)
- [Multi-agent concurrency config in config.toml](https://x.com/pedronauck/status/2083594702620631231)
- [Fast log pruning with JEV scoring](https://x.com/SUOHA_AI/status/2100780634734002230)
