---
title: Eval-Driven Hill-Climbing
description: Improving prompts, skills, tool descriptions, and model settings one change at a time with a held-out split and noise floor check so gains are real.
tags: [ai-infra, evals]
date: 2026-12-24
---

**Eval-driven hill-climbing** is the disciplined loop of reading failing runs, making one small targeted change, and keeping it only when scores improve on *both* your **tuning set** (the cases you read to diagnose bugs) and a **held-out test set** (separate cases you do not peek at while editing). Without that split, prompt edits accidentally memorize the tuning cases and fail on real users.

**Concrete example.** You split 100 labeled tasks into 70 tuning cases and 30 held-out cases. You notice the agent forgets to pass a currency parameter in 12 tuning cases, tighten the tool's parameter description, and re-run: tuning jumps from 72% to 84% and held-out jumps from 70% to 80%, so you keep the change.

Hill-climbing works best on surfaces that are cheap to change and easy to revert: system prompts, skill files, tool descriptions, model choice, and reasoning effort ([automating eval design and hillclimbing](https://claude.dev/blog/automating-eval-design-and-hillclimbing/)). Open-ended rewrites to harness code are slower to attribute and harder to revert.

```mermaid
flowchart TD
  S[Split cases: train + held-out test] --> N{Eval noise < target gain?}
  N -->|no| M[Add cases or repeats]
  N -->|yes| R[Read train failures]
  R --> P[Propose one root-cause patch]
  P --> E[Run eval on train and test]
  E --> C{Both improved?}
  C -->|yes| K[Keep patch]
  C -->|train only or worse| V[Revert patch]
  K --> R
  V --> R
```

## Before round one

Three diagnostic checks keep you from climbing noise ([automating eval design and hillclimbing](https://claude.dev/blog/automating-eval-design-and-hillclimbing/)):

1. **Grader repeatability.** Run the grader twice on the same output. If verdicts flip, fix the grader before touching the agent.
2. **Plumbing health.** Separate timeouts, API errors, and truncated responses from model mistakes so infrastructure hiccups do not look like variance.
3. **Noise floor vs target gain.** Check how far the score can move by chance alone. If random noise is larger than the improvement you want to detect, add cases or repeats first ([[comparing-eval-scores|Comparing Eval Scores]]).

Also check headroom. If your baseline already clears roughly 95%, quality hill-climbing has little room left. Switch the objective to cutting cost or latency while holding accuracy flat.

## The single-change loop

Split your dataset randomly into a **train** set and a held-out **test** set before editing anything. Never inspect test transcripts while designing patches.

In each round:

- Read the failing **train** transcripts and group them by root cause.
- Write one patch aimed at a whole failure class, such as rewriting an ambiguous tool description or adding a missing rule. Small wording tweaks rarely move the score above the noise floor.
- Run the full eval on train and test.
- Apply a strict keep-or-revert rule:

| Train | Held-out test | Decision |
|---|---|---|
| Up | Up | Keep the patch |
| Up | Flat | Revert — likely overfitting to train |
| Flat or down | Any | Revert |

When the score stalls for two or three rounds, stop tuning and inspect the remaining failures. Often they point to a missing tool, bad retrieval, or an ambiguous task rather than a prompt problem ([[eval-harness|Eval Harness]]).

## Quality vs cost objectives

Hill-climbing does not only chase accuracy. Once accuracy meets your bar, hold it fixed as a constraint and optimize token cost or latency. Common levers include moving stable prompt blocks before the cache breakpoint, dropping unused tool schemas, lowering reasoning effort, or testing a smaller model ([[llm-observability|LLM Observability]], [[switching-agent-models|Switching to a Weaker Model]]).

| Manual hill-climbing | Automated loop |
|---|---|
| Human reads train failures and writes each patch | Agent proposes patches from train transcripts and runs the eval |
| Slower per round, high domain intuition | Faster across prompts, skills, and effort grids; needs a strict held-out gate |

> [!important]
> If train improves while the held-out test set stays flat, you are memorizing examples. Revert immediately.

Related: [[evaluation|Evaluation]], [[eval-harness|Eval Harness]], [[comparing-eval-scores|Comparing Eval Scores]], [[self-improving-agent-loops|Self-Improving Agent Loops]].

## Sources

- [Automating eval design and hillclimbing with Claude](https://claude.dev/blog/automating-eval-design-and-hillclimbing/)
- [ClaudeDevs announcement](https://x.com/ClaudeDevs/status/2104676099083190435)
