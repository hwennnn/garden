---
title: Eval Harness
description: Code that reruns every test question against your live app after each change, runs each one several times, and reports what got fixed and what broke.
tags: [ai-infra, evals]
date: 2026-11-08
---

An **eval harness** is the automated test runner that replays every test case against your AI app after each change and reports what improved and what broke (**regressions**). Editing a prompt, swapping a model, or tweaking a tool often fixes one bug while quietly breaking another—the harness catches that before users ever see it.

**Concrete example.** You have 50 saved customer questions. Before merging a prompt change, the eval harness sends all 50 questions through your app three times each, runs your graders on every response, and blocks the merge if any previously passing case now fails every time.

A harness in the agent sense is the code around a model: its tools, its loop and its stop rules ([[Agent Harness]]). Benchmark scores come from someone else's harness, so they say little about your app. The eval harness scores the model and your harness together, the way users meet them. The graders come from [[Evaluation]]; the eval harness is the code that holds the cases, calls the app and compares runs.

```mermaid
flowchart TD
  T[tagged live traces] --> E[error analysis]
  E --> G[goldens with expected answers]
  G --> R[call the live API, 3 runs each]
  R --> M[one metric per failure type]
  M --> C[compare with baseline]
  C -->|always pass to always fail| Block[block the merge]
  C -->|flaky| Read[a person reads it]
```

## Building one

1. **Start from real traffic.** Tag every trace with its source (customer or test) so test runs never mix with users. Read real answers, write down what went wrong, and group the failures into types. That is error analysis, and the types tell you what to test.
2. **Turn traffic into goldens.** A golden is a trusted question plus the answer you expect, written as a decision and the rule behind it: "No. 5 weeks is 35 days, and the window is 30." Keep the questions that pass too; they reveal when a fix for one case breaks another.
3. **Call the app the way users do.** Go through the real HTTP API, not an import of the code, so deploy and auth are tested. Retry server errors, and count a question with missing results as an error, not a pass.
4. **Write one metric per failure type.** Give each metric only the evidence it needs. A "policy correct" check gets the full help center, so it can catch an answer that agrees with the wrong retrieved docs. A "stays in docs" check gets only what the bot actually saw, including tool output. Given the full docs instead, it flags correct order-status answers as made up, because the order status came from a tool, not the docs.

## Run it three times

Both the app and the judge can change from run to run. One worked example asked 20 questions 3 times each:

| Result per question | Count | Meaning |
|---|---|---|
| Passed all 3 runs | 7 | trust it |
| Failed all 3 runs | 5 | real bugs |
| Mixed | 8 | read the traces |

For a flaky question, open its traces side by side. Different answers mean the app is flaky. The same answer with different scores means the judge is flaky, and the metric needs work.

## Compare before you ship

A pass rate says how much moved; a per-question comparison says what moved. Read the report from the bottom up: still failing, now flaky, then the pass rate. Change one thing per run. In the example, a prompt fix took the pass count from 33 to 41 of 60, but a date question kept failing. Its trace showed keyword search never returned the 30-day rule, because "send them back" shares no word with it. Switching to embedding search took it to 54 of 60 with no regressions. A prompt cannot fix a search bug.

## The CI gate

Which rule should block a merge? Here are three options and how they behaved in the worked example:

| Gate rule | What happens |
|---|---|
| Fail on any failed test | Always red, because some goldens fail on main too. People learn to ignore it. |
| Fail on any regression in one run | Judge noise turns into false alarms. |
| Fail when a golden goes from always pass to always fail over 3 runs, or has missing results | Blocks real regressions; flaky cases are listed for a person to read. |

Use the third rule. In the example, each 3-run pass cost about $1.40 in judge calls and the CI check took 8 minutes.

A gate that trips when the pass rate drops a few points is a floor, not a ceiling. If the set is small, the [[comparing-eval-scores|detection floor]] may be larger than the tripwire, and a real regression can pass through. Say the floor on the dashboard next to the score.

Grading only the final answer can hide a bad path, such as a made-up API call or a skipped safety check. Two extensions grade the path too: replay stored agent runs in CI and fail when the tool-call sequence drifts from a known-good one, or mirror a small share of traffic to a new agent version in the background and diff its tool calls and cost without users seeing it ([[trajectories-as-data|Trajectories as Data]]).

For multi-turn agents, PR gates can also run simulated scenarios inside isolated sandboxes with fixtures and both real and synthetic data ([PR scenario simulations](https://x.com/benhylak/status/2118407746076950882); [[agent-scenario-evals|Multi-Tool Scenario Evals]]). For a concrete JSONL dataset, code grader, and 3-run diff, see [[worked-tool-agent-eval|Worked Example: Tool-Using Agent Eval]]. For iterating on prompts without overfitting, see [[eval-driven-hillclimbing|Eval-Driven Hill-Climbing]]. When the model changes, run the same set on both models and compare per task; [[switching-agent-models|Switching to a Weaker Model]] has the steps.

> [!important]
> Gate on clear regressions, not on the pass rate. Add a golden every time a real failure reaches a customer, and refresh the baseline when main gets better.

## Sources

- [PR scenario simulations (Raindrop)](https://x.com/benhylak/status/2118407746076950882)
- [Build your eval harness (article thread)](https://x.com/tonycueva/status/2115089591824744957)
- [Example harness code](https://github.com/tony-confidentai/stride-support-bot)
- [Trajectory gates and shadow traffic](https://x.com/suraj_sharma14/status/2115413286829298029)
- [Evals: how to know whether an AI system actually works](https://x.com/sermakarevich/status/2106453816757354947)
