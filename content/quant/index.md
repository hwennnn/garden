---
title: Quant
tags: [quant, hub]
date: 2026-10-26
description: Counting, expectation, rough estimation, and the arithmetic those three share.
---

Quant math is the small set of tools for reasoning about chance and size: count the outcomes, average them, and estimate big numbers from round factors. Each page here is short and built on worked examples you can check by hand.

```mermaid
flowchart LR
  count[Probability: count outcomes] --> average[Expectation: long-run average]
  count --> estimate[Fermi: multiply round factors]
  math[Mental Math: fast arithmetic] --> count
  math --> estimate
  average --> puzzles[Puzzles: clocks, jugs, weighing]
```

## Chance and averages

Probability tells you how often something happens. Expectation tells you what you get on average if you repeat it many times.

- [[Probability]]: counting equal outcomes, "at least one", conditioning, and Bayes with plain counts
- [[Expectation]]: averages that add up, waiting times, and why noise grows like √n
- [[Mental Math]]: the products, fractions and constants the other pages lean on

## Estimates and puzzles

An estimate multiplies a few round guesses and then checks the answer another way. The puzzles reuse the same counting on small, exact problems.

- [[Fermi Estimation]]: powers of ten, volume scaling, and a few worked sizes
- [[clocks|Clock Hands]]: how fast each hand moves and the angle between them
- [[Classic Brain Teasers]]: ropes, jugs, bits, and a balance scale

## Trading systems

- [[trading-system-architecture|Trading System Architecture]]: the watch, decide, send loop, split into signals, strategy and execution under a risk layer

Start with [[Probability]], then [[Expectation]]. The rest can be read in any order.
