---
title: Learning Loops
description: How scores, labels, and failures from production agent traces flow back into prompts, tools, eval sets, and training, and how to keep that loop honest.
tags: [agent-infra-engineering, ai-infra]
date: 2026-10-28
---

A learning loop takes what happened in real agent runs and uses it to make the next runs better. The trace store and the scores are the raw material; the loop is the process that turns them into a changed prompt, a fixed tool, a new eval case, or training data.

```mermaid
flowchart LR
  P[production runs] --> T[traces + scores]
  T --> S[select: failures, low scores, disagreements]
  S --> L[label / review]
  L --> E[eval set]
  L --> D[training data]
  E --> C[change prompt, tool, or model]
  D --> C
  C -->|gated by evals| P
```

## What to learn from

Most traces aren't worth a look. Start with these:

- Runs that ended in an error, a timeout, or a user retry.
- Runs a grader scored low, or where two graders disagreed.
- Tool calls that needed several retries ([[trajectories-as-data|Agent Trajectories as Data]]).
- A small random sample, so you also see what "normal" looks like.

Clustering similar failures (by embedding the error or final message) shows which problems are common and which are one-offs ([[agent-infra-ecosystem|Ecosystem]]).

## How it flows back

Most fixes are cheaper than training:

- **Prompt or context change**: the model lacked a fact or instruction at the step it failed ([[state-context-and-memory|State, Context, and Memory]]).
- **Tool change**: the tool's errors or output shape confused the model.
- **New eval case**: the failing run becomes a test, so the fix stays fixed ([[evaluation|Evaluation]]).
- **Training data**: many reviewed runs become fine-tuning examples or rewards for reinforcement learning.

Every change ships only if it passes the eval set, and ideally behind a flag to a few tenants first ([[agent-infra-foundations|Foundations]]).

## Keeping it honest

- Keep a held-out eval set that is never used for tuning, or scores climb while real quality doesn't.
- Model graders have known biases, such as favoring longer answers or the first option shown. Check them against human labels on a sample.
- Record which change came from which traces, so a bad change can be traced back and undone.

> [!important]
> Turn every fixed failure into an eval case. A loop without regression tests relearns the same lesson.

## Projects

- From a set of scored traces, build a daily job that picks the 50 worst, clusters them, and writes a short report per cluster.
- Take one cluster, change the prompt, and show the eval set before and after.

## Sources

- [Judging LLM-as-a-Judge (paper)](https://arxiv.org/abs/2306.05685)
- [Reinforcement Learning: An Introduction](http://incompleteideas.net/book/the-book-2nd.html)
- [scikit-learn clustering guide](https://scikit-learn.org/stable/modules/clustering.html)
