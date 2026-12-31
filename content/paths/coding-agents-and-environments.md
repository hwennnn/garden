---
title: Working with Coding Agents Roadmap
description: "A beginner-to-advanced study path (Stage 0 to Stage 5) with hands-on projects for going from basic shell and Git prerequisites to parallel worktrees, hard guardrails, and remote coding-agent workflows."
tags: [roadmap, coding-agents]
date: 2026-12-24
---

Working well with coding agents is a skill you build in layers: first basic terminal and Git fluency, then one well-configured agent, and finally isolated parallel runs and remote execution. Follow Stages 0 through 5 in order; each stage pairs wiki pages with a hands-on project and a concrete "you're done when" check.

```mermaid
flowchart TD
  S0[Stage 0: Shell, Git & Tool-Use Basics] --> S1[Stage 1: Single-Agent Habits & Repo Router]
  S1 --> S2[Stage 2: Dev Environments & Session Control]
  S2 --> S3[Stage 3: Permissions, Guardrails & Codebase Checks]
  S3 --> S4[Stage 4: Worktrees, Parallel Runs & Cross-Model Review]
  S4 --> S5[Stage 5: Remote Execution, Delegation & Team Workflows]
```

Related roadmaps: [[paths/ml-and-ai-infra|ML and AI Infra]], [[paths/backend-engineering|Backend Engineering]].

## Stage 0: Prerequisites (shell, Git, and how coding agents work)

**What to learn:** How processes and shells run commands on your computer, how Git branches and diffs work, and how a coding agent loops between reading files, calling tools, and checking output.

- [ ] [[os-networking/processes-and-threads|Processes and Threads]]: what a running shell command or background process actually is
- [ ] [[os-networking/linux-tools|Linux Tools]]: reading CPU, memory, and open processes when local runs slow down
- [ ] [[ai-infra/minimal-coding-agent|Minimal Coding Agent]]: how an agent loop combines a model, file tools, and a shell

**Hands-on project — Git branch and CLI test check:** Clone a small repo, create a feature branch, make one edit, run its test suite from the terminal, inspect `git diff`, and commit the change — all without touching a GUI.

**You're done when:** You can create a branch, read a diff, run tests from the shell, and revert a bad commit cleanly from memory.

## Stage 1: Single-agent habits and repo routing

**What to learn:** Asking for outcomes with verifiable checks, using plan-then-execute and clarifying Q&A before writing code, and keeping `AGENTS.md` short as a router.

- [ ] [[ai-infra/working-with-coding-agents|Working with Coding Agents]]: outcome prompts, proof, letting the agent build tools, and working asynchronously
- [ ] [[ai-infra/coding-agent-setup-and-permissions|Coding Agent Setup, Config, and Permissions]]: `AGENTS.md` as a router, 7-line doc headers, `docs/adr/`, and `bin/` scripts
- [ ] [[ai-infra/agent-skills|Agent Skills]]: turning repeated multi-step prompts into on-demand skills

**Hands-on project — Repo router and fast check script:** Pick an active repository, add a concise `AGENTS.md` (< 60 lines) pointing to a `docs/adr/` folder and a `./bin/test-fast` script, and complete one feature using plan mode (or a clarifying Q&A step) before writing code.

**You're done when:** A brand-new agent session locates the right subsystem doc via `AGENTS.md`, runs `./bin/test-fast` without you pasting commands, and ships a tested change in one thread.

## Stage 2: Dev environments and session management

**What to learn:** Trade-offs across terminal agents, IDE agents, multiplexers, and cloud/VPS hosts; keeping sessions alive after closing windows; and preserving portable session history across tools.

- [ ] [[ai-infra/coding-agent-environments|Coding Agent Dev Environments]]: neutral comparison of CLI, IDE, multiplexers, and remote runtimes
- [ ] [[ai-infra/agent-terminals|Terminals for Coding Agents]]: separating core runtime from window, agent state visibility, and agents running agents

**Hands-on project — Detached multi-session workspace:** Configure a multiplexer or agent-aware terminal runtime so three local CLI sessions survive closing the terminal window, show clear running/idle/done state, and archive transcripts locally so you can search and hand off a session between two CLI tools.

**You're done when:** You can close your terminal app, reopen it with all three sessions intact, and hand off an unfinished task's context from one CLI agent to another without re-explaining the problem.

## Stage 3: Permissions, guardrails, and agent-friendly codebases

**What to learn:** Replacing click-to-approve fatigue with pre-tool-call safety hooks, least-privilege read-only credentials, auto-fixing linters, and strong types/tests that catch bad edits immediately.

- [ ] [[engineering-practice/agent-friendly-codebase|Agent-Friendly Codebase]]: types, property tests, expect tests, and cheapest-check-first feedback loops
- [ ] [[ai-infra/coding-agent-setup-and-permissions|Coding Agent Setup, Config, and Permissions]]: pre-tool hooks, push locks, and read-only production DB roles
- [ ] [[system-design/untrusted-code-sandbox|Untrusted Code Sandbox]]: isolating untrusted code execution from host secrets
- [ ] [[system-design/network-first-agent-sandboxing|Network-First Agent Sandboxing]]: default-deny L4/L7 egress proxies, credential swapping, and why filesystem-only jails leak

**Hands-on project — Guardrail and pre-commit harness:** Add a pre-tool-call hook (or sandbox policy) that blocks destructive commands (`rm -rf`, force-push, credential reads) and wire an auto-fixing linter plus fast typecheck into pre-commit. Cap context/compaction limits and subagent concurrency in your harness config.

**You're done when:** A test prompt attempting a force-push or reading `~/.ssh` is blocked mechanically before execution, while normal edit-test-commit loops run hands-free.

## Stage 4: Parallel sessions, Git worktrees, and cross-family review

**What to learn:** Isolating concurrent branches with Git worktrees, writing command-based handoff briefs, running cross-family code reviews with a round cap, and choosing between hillclimb, arena, swarm, and interrogate patterns.

- [ ] [[ai-infra/coding-agent-workflows|Coding Agent Workflows]]: worktrees, push locks, cross-family review loops, structured handoffs, and subagent control
- [ ] [[ai-infra/parallel-agent-patterns|Parallel Agent Patterns]]: hillclimb, arena, swarm, and interrogate — and when each is worth the tokens

**Hands-on project — Two-worktree parallel build with cross-family review:** Launch two agents in separate Git worktrees on independent tasks using structured briefs with executable "done when" commands. Run a `./bin/agent-review` script using a second model family on both diffs (capped at 2 rounds) before merging sequentially.

**You're done when:** Both branches build and pass tests simultaneously with zero file conflicts, the second model family catches at least one real issue or confirms clean diffs within 2 rounds, and both merge cleanly to `main`.

## Stage 5: Remote execution, delegation, and team-scale workflows

**What to learn:** Moving heavy or overnight runs off your laptop to a cloud sandbox or self-hosted VPS, delegating outcomes instead of micro-tasks, and coordinating shared setups across a team.

- [ ] [[ai-infra/delegating-to-agents|Delegating to Agents]]: moving from 1–5 supervised agents to trusting remote autonomous runs
- [ ] [[ai-infra/agent-team-setup|Coding Agents Across a Team]]: shared repo config, leader agents, risk-based PR review, and weekly cleanup
- [ ] [[ai-infra/always-on-agents|Always-On Agents]]: durable background execution and schedules

**Hands-on project — Remote overnight agent runner:** Set up a remote container or self-hosted VPS running your terminal runtime over SSH, give it a scoped task queue (such as `TODOS.md` or issue CLI) with executable acceptance checks, and run an autonomous task while your laptop is closed.

**You're done when:** Closing your laptop does not interrupt the run, the remote agent produces a tested branch with a session worksheet and review summary, and you can inspect and merge it from any machine.
