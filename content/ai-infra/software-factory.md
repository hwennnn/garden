---
title: Software Factory
description: A system of agents that turns tickets, pull requests and schedules into merged code, described as tasks, triggers, runs and disposable runners.
tags: [ai-infra]
date: 2026-12-24
---

A **software factory** is a system of agents that turns tickets, pull requests and schedules into merged code on remote machines. Think of it as **CI (Continuous Integration)**—the automated server that builds and tests every commit—except the jobs write and revise the code too. For example, labeling a GitHub issue `auto-fix` triggers a remote worker to open a branch, write a patch, run tests, and submit a PR for review. Five terms describe one:

- **Task**: a kind of work defined once and run many times (explore, decompose, implement, review, rework, ratchet).
- **Trigger**: the event that starts a run — a tracker or git-host change, a clock, or another run.
- **Run**: one execution of a task on one runner. A run never waits for a human; it ends, and a human's later action triggers a new run.
- **Runner**: the disposable machine a run executes on. Its only memory of earlier runs is the tracker, the git host and the orchestrator.
- **Orchestrator**: receives triggers, starts runs, and tracks queued, in-flight and finished state.

## Example chain

```mermaid
flowchart LR
  T[ticket labelled ready] --> I[implement until checks pass]
  I --> R[automated review]
  R -- fail --> W[rework only what review named] --> R
  R -- pass --> H[human review and merge]
```

After a fixed number of failed reviews (usually three), rework stops and labels the PR for a human. Other common tasks include **explore** (triaging new tickets), **decompose** (splitting a spec into a dependency graph of tickets) and **ratchet** (a daily PR removing one file from a lint-exception list). For a runnable four-role implementation, see [[software-factory-worked-example|Minimal Software Factory (Worked Example)]].

## Choosing runners

| Runner type | Who owns the loop | Who owns the machine |
|---|---|---|
| CI runner | You, inside the CI job | CI vendor or you |
| MicroVM API | You | Provider |
| Bundled agent platform | Vendor | Vendor |
| Own VPS or containers | You | You |

Pick runners per task — for example a cheap CI runner for review and a microVM for implementation ([[untrusted-code-sandbox|Untrusted Code Sandbox]]). Capture traces through the harness's OpenTelemetry export or SDK hooks; an HTTP gateway sees model calls but misses tool calls ([[llm-observability|LLM Observability]]).

## Who pings whom

At high volume, the balance flips: instead of a person pinging an agent in a terminal, agents find work and ping the person in chat, PRs or trackers with focused questions ([source](https://x.com/BHolmesDev/status/2115508140192219365)). Open skill packs and orchestrators pair persistent per-repo captains, cloud VMs, cross-model review and merge-on-green workflows ([gstack](https://x.com/garrytan/status/2130339030223159538), [tstack](https://github.com/t3dotgg/tstack)).

## Practices from running factories

Teams operating real factories report several consistent patterns:

- **Control plane and read-only sandboxes.** A central control plane routes jobs; sandboxed workers hold only read tokens. Every job's instructions live as versioned skills in the repo ([source](https://x.com/pranshgupta54/status/2117232219886678236)).
- **The opener owns the PR.** The agent that opens a PR tracks it to merge, with a watchdog nudging stuck PRs ([[durable-runs|Durable Runs]]).
- **Blind review and failing-first tests.** A separate reviewer sees only the diff and original ticket, and no fix merges without a test that fails on the old code ([[ai-code-review-pipeline|AI Code Review Pipeline]]).
- **Agents find and verify work.** One small-fix factory runs testing agents 24/7 to file tickets on edge cases, worker agents to open PRs, and QA agents to verify before merge ([source](https://x.com/tonychang430/status/2118021727405920767)).
- **Fleet scale and self-improvement.** One ten-person company reported 77,000 substantial changes in 30 days (~108/hour) using a permanent fleet of domain-owning agents spending 30x payroll on tokens ([source](https://x.com/jsnnsa/status/2115623382721126826)). Another running factory reported 43 of its first 332 merged PRs were the factory improving itself ([source](https://x.com/pranshgupta54/status/2117232219886678236)), and engineers restructuring repos for autonomous agents have shipped 3,000+ PRs in five months ([source](https://x.com/alanchen/status/2092678306303017016)).

## Five-stage autonomous factory loop

High-volume factories converge on five concrete stages that replace human babysitting with explicit files, mechanical checks, blind review, and a single writer to `main`:

```mermaid
flowchart LR
  Decide[1: Decide] --> Enforce[2: Enforce]
  Enforce --> Split[3: Split]
  Split --> Land[4: Land]
  Land --> Improve[5: Improve]
  Improve -.-> Decide
```

1. **Decide once in short files.** Keep three one-page decision files—`design-principles` (tradeoffs and defaults), `project-goals` (priorities and metrics), and `empirical-research` (how to test an idea before building)—so agents stop pausing every ten minutes to re-ask the same questions.
2. **Enforce in code, not prose.** Move rules out of long prompt files into deterministic checks along a strictness ladder: fast custom lint rules (`oxc`), **mutation testing** (`Stryker`, which plants deliberate bugs to see whether tests catch them), deterministic network simulation (`Turmoil` for Rust distributed systems), and [[formal-verification|formal proofs]] (`TLA+` and `Lean`) reserved for invariants that can never break, such as payments.
3. **Split builders and reviewers blindly.** An agent reviewing its own diff approves its own blind spots. Run two isolated builders on different models, hand both outputs anonymously to two reviewers on different models, block only on reproducible bugs, and cap debate at two rounds (see [[parallel-agent-patterns|Parallel Agent Patterns]] and [[verification-skill|Verification Skill]]).
4. **Land through one single-writer merge queue.** Even with thousands of parallel agent runs, only one merger bot (`Lander` or Rust's `bors` pattern) writes to `main`. It tests small batches (three changes or fewer) across Linux, macOS, and Windows; on a red run it bisects the batch, kicks back only the broken change, and lands the rest. Fast CI is mandatory here—otherwise the queue backs up (see [[agent-native-ci|Agent-Native CI]] and [[deterministic-agent-orchestration|Deterministic Agent Orchestration]]).
5. **Improve skills with blind A/B evals.** Before keeping a new prompt rule or skill edit, run the old and new versions on the same tasks with a blind judge (for example with `promptfoo`). Keep the edit only if it wins; delete it if it makes no difference (see [[harness-decay-and-model-coupling|Harness Decay and Model Coupling]]).

## A counterpoint on the label

Not everyone likes the "software factory" label. One critique calls it vague marketing: you don't need a vendor factory, just strong software engineering that pushes decisions out of model judgment and into deterministic codebase layers you own — types, lints, fast tests, formal checks and evals ([source](https://x.com/poteto/status/2118613050462728659), [source](https://x.com/poteto/status/2130046873268334977)). Companies selling factories often ship less software than teams investing directly in deterministic engineering ([source](https://x.com/thdxr/status/2118604739428426223)).

> [!important]
> Keep state in the tracker and git host, not on the runner, and invest in deterministic checks before adding more orchestration.

Related: [[software-factory-worked-example|Minimal Software Factory (Worked Example)]], [[judgment-to-determinism|From Agent Judgment to Determinism]], [[agent-engineering-principles|Agent Engineering Principles]], [[delegating-to-agents|Delegating to Agents]].

## Sources

- [Software factory as marketing; spend tokens on deterministic work](https://x.com/poteto/status/2118613050462728659)
- [The term is too vague; name concrete techniques](https://x.com/poteto/status/2130046873268334977)
- [Sellers of software factories ship little software](https://x.com/thdxr/status/2118604739428426223)
- [Practices from a running factory](https://x.com/pranshgupta54/status/2117232219886678236)
- [Testing, worker and QA agents](https://x.com/tonychang430/status/2118021727405920767)
- [Spawn: 10 people and a permanent agent fleet](https://x.com/jsnnsa/status/2115623382721126826)
- [Restructuring projects so agents ship 3,000+ PRs in 5 months](https://x.com/alanchen/status/2092678306303017016)
- [gstack open-source factory workflow](https://x.com/garrytan/status/2130339030223159538)
- [Agents ping the human](https://x.com/BHolmesDev/status/2115508140192219365)
- [tstack repository](https://github.com/t3dotgg/tstack)
- [Five-stage autonomous software factory practices: decision files, enforcement ladder, blind review, Lander merge queue, and blind skill A/B evals (@0xCodez summarizing Lauren Tan / @poteto)](https://x.com/0xCodez/status/2138366337223414102)
