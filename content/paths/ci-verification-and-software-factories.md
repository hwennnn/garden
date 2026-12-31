---
title: CI, Verification and Software Factories Roadmap
description: A six-stage roadmap from agent-friendly codebases and fast CI to verification loops, AI code review, multi-agent teams and self-improving software factories.
tags: [roadmap, engineering-practice, ai-infra]
date: 2026-12-24
---

This roadmap takes you from a standard codebase to a fast, self-verifying pipeline where coding agents ship reliable pull requests in parallel. Each stage builds on the previous one: fix the codebase and CI first, then add proof-based verification and automated review, and only then scale out to parallel agents and factories.

```mermaid
flowchart LR
  S0[0 - Prerequisites] --> S1[1 - Codebase & Principles]
  S1 --> S2[2 - Fast CI]
  S2 --> S3[3 - Verification & Proofs]
  S3 --> S4[4 - Review & Blast Radius]
  S4 --> S5[5 - Parallel & Bot Teams]
  S5 --> S6[6 - Factories & Self-Improvement]
```

## Stage 0: Prerequisites

**What to learn:** Basic Git workflows (branches and **worktrees**—separate checkouts of the same repo so two tasks never overwrite each other's files), shell scripts, HTTP APIs, automated tests, and how a single coding agent loop runs. **CI (Continuous Integration)** is the automated server that builds and tests every code change before it merges.

- [ ] [[backend/rest-apis|REST APIs]]: HTTP contracts used by webhooks, CI checks, and agent APIs
- [ ] [[ai-infra/minimal-coding-agent|Build a Minimal Coding Agent]]: how one coding agent reads files, edits code, and runs shell commands
- [ ] [[ai-infra/agent-harness|Agent Harness]]: how the harness checks permissions and bounds the loop
- [ ] [[engineering-practice/verification|Verification]]: why running real code beats trusting prose claims

**Hands-on project:** Create two git worktrees of a small repo, run its test suite from the shell in each worktree at the same time, and write one failing unit test that turns green after a one-line fix.

**You're done when:** Both worktrees run tests independently without colliding, and you can explain why a single agent needs an automated test check before scaling to parallel runs.

## Stage 1: Agent-friendly codebases and principles

**What to learn:** Why codebase shape beats long prompt files, how to push agent judgment into deterministic layers, and how to turn repeated agent mistakes into compile-time or lint-time errors.

- [ ] [[engineering-practice/agent-friendly-codebase|Agent-Friendly Codebase]]: types as feedback, expect tests and making illegal states unrepresentable
- [ ] [[engineering-practice/agent-engineering-principles|Agent Engineering Principles]]: proving work, building levers, fixing root causes and separating shared state
- [ ] [[engineering-practice/judgment-to-determinism|From Agent Judgment to Determinism]]: the seven-layer stack from codebase shape down to prompts
- [ ] [[engineering-practice/make-mistakes-impossible|Make Repeated Mistakes Impossible]]: shifting repeated mistakes left into architecture, types, lints and tests

**Hands-on project:** Pick a small repo you own. Mine the last 20 bug-fix commits for two recurring mistake classes. Eliminate one with a stricter type or module boundary and the second with a custom lint rule whose error names the fix, then prove both checks fail on the old buggy commit.

**You're done when:** A fresh coding agent working in the repo hits your new type or lint error on the old pattern and fixes it on the first retry without extra prose instructions.

## Stage 2: Fast, selective and economical CI

**What to learn:** Why slow CI bottlenecks agent throughput, how to profile runner wait vs setup vs execution time, and how to cut wall time to 1–2 minutes while cutting runner bills.

- [ ] [[engineering-practice/fast-ci|Fast CI Pipelines]]: measuring queue, setup and test time, faster toolchains and pre-push checks
- [ ] [[engineering-practice/agent-native-ci|Agent-Native CI]]: push-to-green p95 budgets, Perfetto workflow traces, single-command local checks, and daily agent-run CI audits
- [ ] [[engineering-practice/ci-job-splitting|CI Job Splitting]]: splitting monolithic jobs into parallel shards without starving runners
- [ ] [[engineering-practice/ci-test-selection|CI Test Selection]]: running affected tests on PRs and full suites on main and merge queues
- [ ] [[engineering-practice/ci-spot-runners|CI Spot Runners]]: cutting runner cost up to 10x with spot instances and saved images

**Hands-on project:** Pull the last 50 CI runs for a repo, split every job into wait, setup and run time, fix caching, add path filtering plus dependency-graph test selection on PRs, and split the slowest test job into parallel shards balanced by recorded runtime.

**You're done when:** PR checks finish in under two minutes with zero cache misses on unchanged lockfiles, while `main` still runs the full test suite.

## Stage 3: Verification loops, proof and formal methods

**What to learn:** How to replace "it compiles" with runnable proof, how to prune useless tests, how to build and maintain a repo verification skill, and when to reach for digital twins or formal models.

- [ ] [[engineering-practice/verification|Verification]]: evidence of behavior over proxies
- [ ] [[engineering-practice/checks-that-can-fail|Checks That Can Fail]]: proving a test or check actually goes red on broken code
- [ ] [[engineering-practice/tests-that-guard-nothing|Tests That Guard Nothing]]: finding and deleting brittle, implementation-pinned tests
- [ ] [[engineering-practice/verification-skill|Verification Skill]]: writing and maintaining a launch-doctor-drive-evidence-cleanup skill
- [ ] [[engineering-practice/digital-twin-tests|Digital Twin Tests]]: headless end-to-end testing in deterministic local clones
- [ ] [[engineering-practice/formal-verification|Formal Verification]]: statecharts, TLA+ model checking and bounded checkers for concurrency bugs

**Hands-on project:** Write a repo-local verification skill (`Launch`, `Doctor`, `Drive`, `Evidence`, `Cleanup`) plus a three-feature map for a web API or CLI app. Run it end to end, prove the evidence file survives teardown, and run a test-pruning audit that deletes or rewrites tests that still pass when you break the feature.

**You're done when:** An agent with no prior context can read your verification skill, start the app from an empty data directory, verify a feature, clean up its own process, and leave a verifiable proof artifact behind.

## Stage 4: Code review, AI review pipelines and blast radius

**What to learn:** How to keep human review focused on risky changes, how to stop agent authors and agent reviewers from looping forever, how to cut AI reviewer cost, and how to prove blast radius with code.

- [ ] [[engineering-practice/code-review|Code Review]]: reviewing objectives, readable diffs and scoping PRs to one purpose
- [ ] [[engineering-practice/ai-code-review-pipeline|AI Code Review Pipeline]]: `REVIEW.md`, parallel voted bug hunters, convergence rules and cost control
- [ ] [[engineering-practice/blast-radius-analysis|Blast Radius Analysis]]: the five-step evidence ladder and proving the one safety fact with runnable code

**Hands-on project:** Add a `REVIEW.md` to a repo, wire up a fresh-context blind reviewer that only reads the issue and `git diff`, cap rework at three rounds, and score the reviewer against 10 real historical bug PRs plus 10 clean PRs.

**You're done when:** Your review pipeline catches at least 7 of the 10 historical bugs, flags fewer than 2 false positives on the clean PRs, and terminates within three rounds on every test case.

## Stage 5: Parallel agent patterns and multi-agent teams

**What to learn:** When to use hillclimb, arena, swarm or interrogate; how to delegate outcomes instead of step-by-step tasks; and how to organize a small team of specialist agents around a lightweight coordinator and shared durable memory.

- [ ] [[ai-infra/working-with-coding-agents|Working with Coding Agents]]: asking for outcomes, giving full visibility and demanding proof
- [ ] [[ai-infra/delegating-to-agents|Delegating to Agents]]: trust ladders, parallel delegation and reviewing outputs
- [ ] [[ai-infra/parallel-agent-patterns|Parallel Agent Patterns]]: hillclimb, arena, swarm and interrogate
- [ ] [[ai-infra/mixed-model-agent-teams|Mixed-Model Agent Teams]]: cross-family review and role-to-model matching
- [ ] [[ai-infra/router-worker-agents|Router and Worker Agents]]: keeping one lightweight router over isolated workers
- [ ] [[ai-infra/dynamic-workflows|Dynamic Agent Workflows]]: splitting work into graphs only when needed
- [ ] [[ai-infra/agent-team-setup|Coding Agents Across a Team]]: shared plugins, small specialist teams, cost rules and cleanup cadence
- [ ] [[ai-infra/chief-of-staff-agent|Chief-of-Staff Agent]]: coordinator context hygiene, shared durable brains and one prioritized review queue

**Hands-on project:** Run an `arena` bakeoff across two models in separate git worktrees on a real refactor, judge them against a four-item rubric, graft the best idea from the runner-up, and run `interrogate` on the merged diff keeping only findings proven by a failing command.

**You're done when:** You ship one clean PR with a synthesis note, zero unproven review findings, and all worktrees cleanly removed.

## Stage 6: Software factories and self-improving loops

**What to learn:** How to connect trackers, disposable sandboxes, blind checkers and scheduled improvers into an autonomous loop, and how to test skill edits with blind A/B evals so the system gets better without drifting.

- [ ] [[ai-infra/software-factory|Software Factory]]: tasks, triggers, runs, runners, orchestrators and the counterpoint on the label
- [ ] [[ai-infra/deterministic-agent-orchestration|Deterministic Agent Orchestration]]: hierarchical delegation vs typed workflow engines when PR volume scales
- [ ] [[ai-infra/software-factory-worked-example|Minimal Software Factory (Worked Example)]]: a runnable four-role planner-worker-checker-improver loop
- [ ] [[ai-infra/self-improving-agent-loops|Self-Improving Agent Loops]]: truth maps, mistake classes and blind A/B testing skill edits
- [ ] [[ai-infra/self-tuning-agents|Self-Tuning Agents]]: runner plus background improver and session-tree logs

**Hands-on project:** Implement the four-role factory loop (Planner, Worker in a worktree with read-only credentials, Blind Checker, Weekly Improver) on a sandbox repo with five small bug tickets. Run all five end to end, then run the Improver over the failed round-1 verdicts to generate one new lint or regression test PR.

**You're done when:** At least four of the five tickets reach a green PR with failing-before/passing-after tests, stuck tickets escalate after three rounds without looping, and the Improver produces one verified structural check.
