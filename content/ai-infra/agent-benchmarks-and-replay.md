---
title: Agent Benchmarks and Replay
description: How deterministic replay isolates agent regressions, what major public agent benchmarks actually measure, and why leaderboard scores diverge from production.
tags: [ai-infra, evals, agents]
date: 2027-01-01
---

Evaluating a single-turn prompt is easy: feed the same input string, check the output. Evaluating a multi-step agent is harder because the world moves underneath it—APIs change, websites update, and model sampling varies from run to run. **Replay** makes agent runs reproducible enough to debug regressions; **benchmarks** give standardized yardsticks across tasks and models.

## Deterministic replay

**Replay** re-runs an agent (or a new prompt/model version) against a recorded slice of the world so you can compare two versions on the exact same inputs without hitting live external services. The recorded prompts can come from [[agent-tracing-architecture|content-addressed trace storage]], while the environment snapshot restores the files.

```mermaid
flowchart LR
    A[Production trace] --> B[Recorded tool and HTTP fixtures]
    A --> C[Sandbox filesystem snapshot]
    B --> D[Replay harness]
    C --> D
    D --> E[Candidate prompt or model]
    E --> F[Compare trajectory and end state]
```

Three layers make replay work in practice:

1. **Tool and HTTP cassettes.** Record every external tool call's request and response (like VCR in web testing). During replay, intercept outbound calls and return the recorded payload, matching on normalized arguments.
2. **Environment snapshots.** For coding or shell agents, pin the exact Git commit, container image, and filesystem state before the run starts so tests run identically every time. [[system-design/sandbox-snapshots-and-warm-pools|Copy-on-write snapshots]] make these starting states cheap to clone.
3. **Controlled clocks and seeds.** Freeze wall-clock timestamps and random seeds when prompts or tool queries depend on "today" or pagination tokens.

### Where replay breaks

Recorded cassettes work only along the **recorded path**. As soon as a new model version chooses a *better* tool argument or explores a different file, the cassette misses. That creates a trade-off:

- **Strict cassette replay** is fast, cheap, and ideal for unit-testing harness logic, parser fixes, and prompt regressions on identical trajectories.
- **Containerized sandbox environments** (mocked backends, seeded Postgres databases, local web apps) cost more to maintain, but let the agent take genuinely new paths and still be graded on the real end state (see [[agent-scenario-evals|Agent Scenario Evals]]).

## Major public agent benchmarks

Public benchmarks measure specific slices of agent capability, each with a distinct grading setup:

| Benchmark | Domain | Grading method | What it exposes |
|---|---|---|---|
| **SWE-bench / Verified** | Real GitHub bug fixes ([SWE-bench](https://arxiv.org/abs/2310.06770)) | Run repo's real unit test patch inside Docker | End-to-end repo navigation, editing, and test debugging |
| **WebArena** | Self-hosted web apps (e-commerce, GitLab, forum) ([WebArena](https://arxiv.org/abs/2307.13854)) | Programmatic DOM/DB end-state checks | Multi-step browser planning and state tracking |
| **OSWorld** | Full desktop OS (Ubuntu, LibreOffice, VS Code, Chrome) ([OSWorld](https://arxiv.org/abs/2404.07972)) | Execution-based OS state scripts | Cross-application GUI + CLI grounding |
| **τ-bench (tau-bench)** | Policy-constrained retail & airline support ([τ-bench](https://arxiv.org/abs/2406.12045)) | Database state match + `pass^k` over repeated trials | Consistency under multi-turn user simulation and policy rules |

## Why benchmark scores diverge from production

A model topping a public leaderboard still fails on your product for four reasons:

- **Harness coupling.** Benchmark scores measure the *model + scaffold* pair, not the model in isolation. Changing tool schemas or retry logic can swing SWE-bench scores more than switching model generations (see [[harness-decay-and-model-coupling|Harness Decay and Model Coupling]]).
- **Data contamination.** Public GitHub issues and benchmark prompts leak into pretraining or post-training corpora, inflating scores on known repos while leaving novel codebases untouched.
- **Clean environments.** Benchmarks freeze dependencies and remove flaky auth, rate limits, and ambiguous user requests that dominate production failure rates.
- **Single-try optimism.** Reporting `pass@1` hides variance. On τ-bench, agents that pass a task once often fail when required to pass `k` times in a row (`pass^k`). See [[comparing-eval-scores|Comparing Eval Scores]].

> [!important]
> Use public benchmarks to shortlist models, not to declare production readiness. Build your own regression suite from real production traces (see [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]]) and pair cassette replay for fast CI checks with sandboxed end-state evals for real agent changes.

## Sources

- [SWE-bench: Can Language Models Resolve Real-World GitHub Issues?](https://arxiv.org/abs/2310.06770)
- [WebArena: A Realistic Web Environment for Building Autonomous Agents](https://arxiv.org/abs/2307.13854)
- [OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks](https://arxiv.org/abs/2404.07972)
- [τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045)
