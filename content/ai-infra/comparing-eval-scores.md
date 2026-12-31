---
title: Comparing Eval Scores
description: Report every eval rate with an interval, compare versions on the same cases, and treat a difference that includes zero as noise.
tags: [ai-infra, evals]
date: 2026-11-08
---

An eval score is a sample from a larger set of possible inputs. The honest statement is not "accuracy is 70%" but a range that would likely cover the true rate if you drew another set of the same size.

```mermaid
flowchart TD
  A[Score both versions on the same cases] --> B[Difference and interval]
  B --> C{Interval includes zero?}
  C -->|yes| D[Noise: keep the earlier version]
  C -->|no| E[Real change: also count cases that got worse]
```

## Error bars

Resample the per-case results many times (a bootstrap) and look at the spread. On 60 tickets with 70% accuracy, a 95% interval can run from about 58% to 82%. Most published gaps between models are smaller than an interval of that width, so a headline without a range overstates how sure you can be.

When several questions share a source, such as questions drawn from the same document, treat them as a cluster rather than as independent draws. Otherwise the interval looks tighter than it is.

## Comparing two versions

Score both versions on the same cases. Case difficulty then cancels out, and the interval on the difference is tighter than the interval on either rate alone.

A worked comparison held the pass rate at 70% for both versions. The paired difference was 0, with a 95% interval from about −12 to +12 points. They traded wins and losses: the new version got worse on 14% of cases while improving on others. The headline "same pass rate" hid a product that got better for some inputs and worse for others.

A difference whose interval includes zero is noise, not a win. Report the interval and the count of cases that got worse, not only the two headline rates.

## Detection floor

With 60 cases, the smallest change you can reliably detect is about 12 percentage points. A 5-point regression is invisible at that size. That floor comes from a power calculation, and it tells you how many cases you need before you can answer the question you are asking. Below the floor you need more data, not a cleverer test.

If you try many prompt variants and pick the best, one of them will look better by luck. Confirm the winner on fresh cases, or correct for the number of comparisons.

> [!important]
> Every rate gets an interval. Every comparison is paired. Know the detection floor before you treat a change as real.

Related: [[Evaluation]], [[eval-harness|Eval Harness]], [[llm-judges|LLM Judges]].

## Sources

- [Evals: how to know whether an AI system actually works](https://x.com/sermakarevich/status/2106453816757354947)
- [Adding Error Bars to Evals](https://arxiv.org/abs/2411.00640)
