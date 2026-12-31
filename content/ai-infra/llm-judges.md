---
title: LLM Judges
description: A model that grades another model's output is a classifier, so measure how many failures it catches and how many good outputs it passes, on labels you didn't tune on.
tags: [ai-infra, evals]
date: 2026-11-08
---

An **LLM judge** is a model that grades another model's output against one criterion. Treat it as a classifier: it says pass or fail, and it can be wrong both ways. Add a judge last, only for failures that need reading, after [[error-analysis|Error Analysis]] has shown you what to check.

## Writing the judge prompt

Keep each judge narrow. A good prompt has:

- one failure to check, asked as a pass or fail question
- only the parts of the trace that failure needs, since extra context makes the judge worse
- examples from traces you already graded, each with a written critique of why it passed or failed
- an "unknown" option, so it doesn't guess
- a request for evidence, such as the sentence that is unsupported, so a person can check the verdict in seconds

Binary questions about specific errors beat a single 1-to-5 quality score. One study found that a holistic judge gave a perfect 5 to a summary with three planted factual errors, while yes-or-no questions about those errors caught them. For "is this claim supported by this context", a small detector trained only for that question is often cheaper and more consistent than a general judge.

Give the judge the evidence the question needs: the retrieved passages, the tool calls, and the final state, not only the chat. A judge that sees only the user-visible conversation tends to rate how the exchange felt, not whether the task got done. In one 2026 audit, a satisfaction judge that saw only the chat was no better than a coin flip at telling working agents from broken ones (AUC 0.49). A judge that also saw the tool calls and whether the task was resolved did much better (AUC 0.73).

## Why agreement lies

Say 10 of your 100 labeled traces are failures. A judge that always says pass agrees with you 90% of the time and catches nothing. So measure two numbers, where "positive" means a failure:

- **True positive rate (TPR):** of the real failures, how many the judge caught.
- **True negative rate (TNR):** of the good outputs, how many it passed.

| Judge | Caught failures | Passed good ones | TPR | TNR | Agreement |
|---|---|---|---|---|---|
| Always pass | 0 of 10 | 90 of 90 | 0% | 100% | 90% |
| Real judge | 8 of 10 | 81 of 90 | 80% | 90% | 89% |

The useful judge has lower agreement. Pick targets by what a missed failure costs compared with a false alarm. Cohen's kappa measures agreement beyond chance: raw agreement of 60% can sit next to a kappa of 0.15 when most outputs already pass, because always saying pass would have agreed almost as often.

## What throws judges off

Judges fail in predictable ways. Each has a cheap mitigation.

- **Position.** In a pairwise comparison the judge often prefers whichever answer is shown first. Grade both orders, and count a win only if both agree.
- **Length.** Longer answers win even when they are no better. Prefer yes-or-no questions that do not reward length, or correct for it.
- **Self-preference.** The judge favours answers in its own model family's style. Use a judge from a different family than the system under test.
- **Judge identity.** Swapping the judge model can change which system wins. Record the judge model and version with every result.

## Pointwise rubrics vs pairwise comparison

Model-based graders come in two shapes:

- **Pointwise (binary pass/fail rubric):** grades one output against explicit criteria. Best for CI gates and tracking absolute failure rates over time.
- **Pairwise (A vs B):** shows two outputs side by side and asks which is better. Easier for models to calibrate on subtle quality differences, but always **swap A/B order** on a second pass to cancel position bias, and avoid using the same model family to judge its own outputs when comparing against a rival (self-preference bias).

When you know a binary judge's true positive rate (`TPR`) and true negative rate (`TNR`) on a held-out human-labeled test set, correct the raw observed pass rate `p_obs` using the **Rogan-Gladen estimator** (`p_true = (p_obs + TNR - 1) / (TPR + TNR - 1)`) so judge error does not masquerade as model improvement.

## Test on labels you didn't tune on

Get labels from one domain expert, then split them:

| Split | Share | Use |
|---|---|---|
| Train | 10-20% | few-shot examples in the prompt |
| Dev | 40-45% | compare and refine the judge |
| Test | 40-45% | one final check |

Aim for 30 to 50 pass and 30 to 50 fail examples in both dev and test. Start with the most capable model, so you know the judge can match your labels. Then try smaller, cheaper models and measure how much TPR and TNR you lose. A decent judge you can run on every trace often beats a very accurate one that is too expensive to run regularly.

## One run vs every run

One passing run shows the agent *can* do a task. **pass^k** asks whether all k runs of the same task pass. At 80% per run and k = 3:

- pass@3 (at least one passes): 1 − 0.2³ ≈ 99%
- pass^3 (all three pass): 0.8³ ≈ 51%

Use pass@k when a person can retry or pick the best output, like code generation. Use pass^k when users expect it to work every time, like refunds and bookings.

Grade the result, not the path. Agents find valid tool orders you didn't expect, so a fixed expected sequence makes tests brittle. If a task fails on every run, suspect the task or the grader before the agent. One benchmark score went from 42% to 95% after grading bugs were fixed, including one that rejected "96.12" when it wanted "96.124991…".

Small eval sets are noisy too. With 100 cases at 80%, the 95% confidence interval is about ±1.96 × √(0.8 × 0.2 / 100) ≈ ±8 points. A move from 80% to 83% after a prompt change is probably noise.

> [!important]
> Report TPR and TNR separately, on held-out labels. A single agreement number can pick the judge that catches nothing.

Related: [[Evaluation]], [[eval-harness|Eval Harness]], [[comparing-eval-scores|Comparing Eval Scores]].

## Sources

- [Everything you need to know about agent evals](https://x.com/luhsnaa/status/2116919712156430385)
- [AI evals FAQ](https://hamel.dev/blog/posts/evals-faq/)
- [Using LLM-as-a-judge](https://hamel.dev/blog/posts/llm-judge/)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Evals: how to know whether an AI system actually works](https://x.com/sermakarevich/status/2106453816757354947)
