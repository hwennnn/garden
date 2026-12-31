---
title: Agent Eval Coverage
description: The checks an agent needs beyond one accuracy score, from a fixed baseline and step grading to broken tools, long conversations, release gates, shadow traffic and cost.
tags: [ai-infra, evals]
date: 2026-12-15
---

**Agent eval coverage** is the full set of checks that tells you whether an agent behaves reliably across real-world conditions—not just whether it answered one easy question correctly.

**Concrete example.** An agent might score 92% on clean, single-turn questions, yet silently loop 30 times when an external API returns a 503 error or forget a user's budget limit on turn 8. Good coverage combines baseline accuracy, step-level tool checks, fault injection, long-conversation tests, and cost caps.

```mermaid
flowchart LR
  D[Golden dataset] --> B[Baseline score]
  B --> G[Graders: steps and judges]
  G --> CI[Gate on every pull request]
  CI --> S[Shadow traffic]
  S --> M[Judge vs human disagreements]
  M --> G
```

## Start with a fixed baseline

A golden dataset is a graded set of questions you run against every version, for example 500 of them. Scrub personal data out of it. Check that test items haven't leaked into what the model has already seen (contamination). Sample it so each kind of task gets its fair share (stratified sampling). The goal is a deterministic baseline score that every change is compared against. [[comparing-eval-scores|Comparing Eval Scores]] covers how to compare two runs fairly.

## Grade the steps, not only the answer

A right final answer can hide wrong steps. A step-level grader fails a run when the agent calls tools out of order or changes state incorrectly, even if the final answer is correct. [[testing-agents-and-harnesses|Testing Agents and Harnesses]] covers when a strict tool order is a real requirement and when several paths are fine.

For a coding or data agent, don't just read the output. Run the generated code or SQL in an isolated sandbox and check that the result is correct.

When a model does the grading, one setup uses three strong models per output. It flags cases where they disagree and corrects for two known judge biases: favoring longer answers (verbosity bias) and favoring whichever answer comes first (position bias). Then collect the cases where the model judge and a human expert disagree, and use them to update the rubric. [[llm-judges|LLM Judges]] goes further.

## Break the environment on purpose

Real tools fail. A mock API server can randomly return 500 errors, rate limits and malformed JSON. That lets you grade the agent's retries, backoff and fallback, not just the happy path. An adversarial fuzzer goes further: it injects malicious payloads, including indirect injections, and measures how much damage gets through. [[prompt-injection|Prompt Injection]] covers the attack itself.

Long conversations fail in their own way. A 20-turn test can set a strict constraint in turn 2 and check that the agent still applies it in turn 18. That catches context drift. [[state-context-and-memory|State, Context and Memory]] covers what the model actually sees each turn.

## Gate releases and watch live traffic

A CI job can replay golden trajectories on every pull request and block the merge if tool-call accuracy drops by more than a set amount, such as 2%. [[eval-harness|Eval Harness]] covers building that gate.

Offline sets are still a stand-in for real use. Shadow traffic routes a slice of live requests, such as 5%, to a new agent version, grades those runs silently, and alerts when quality or model behavior drifts over time ([evals study checklist](https://x.com/suraj_sharma14/status/2081273315901964705)). For retrieval-heavy agents, pair these with grounding and citation checks ([[web-search-and-retrieval-evals|Web Search and Retrieval Evals]]). [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]] covers turning live traces into regression cases.

## Price the accuracy

An agent that scores well but costs too much to run is not useful. Compare several model and prompt pairs on accuracy and token cost, then pick the cheapest one that clears your accuracy bar, for example 95%. Plotting them gives a Pareto curve: the pairs where nothing cheaper scores higher. [[llm-observability|LLM Observability]] puts cost and outcome on one trace.

| Check | What it catches |
|---|---|
| Golden dataset | Quality changes against a fixed baseline |
| Step grader | Right answer reached through wrong steps |
| Sandbox execution | Code or SQL that looks right but doesn't run correctly |
| Judge panel and disagreement review | Unreliable or drifting model graders |
| Fault-injecting mocks | Bad retry and fallback behavior |
| Adversarial fuzzing | Injected instructions that get through |
| Long-conversation test | Forgotten constraints |
| CI gate | Regressions before merge |
| Shadow traffic | Failures that only real requests show |
| Cost curve | Paying for accuracy you don't need |

> [!important]
> A correct final answer is one signal. Steps, broken tools, long conversations, live traffic and cost each need their own check.

Follow these checks in order on the [[paths/agent-evals|Agent Evals Roadmap]].

## Sources

- [Agent evals study checklist](https://x.com/suraj_sharma14/status/2081273315901964705)
- [12 agent eval projects](https://x.com/suraj_sharma14/status/2132090660693983418)
