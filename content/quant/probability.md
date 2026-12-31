---
title: Probability
tags: [quant]
date: 2026-10-26
description: Counting equally likely outcomes, then conditioning and Bayes with natural frequencies.
aliases: [Bayes, conditional probability]
---

When every outcome is equally likely, probability is just counting: P(event) = outcomes in the event ÷ all outcomes. Most puzzle-style questions come down to counting the right set carefully. Averages and waiting times are on [[Expectation]].

## Counting outcomes

Two dice have 6 × 6 = 36 ordered outcomes. Keep the order: (3, 5) and (5, 3) are two different outcomes, but (4, 4) is only one.

| Event | Outcomes | Probability |
|---|---|---|
| Sum is 7 | (1,6) (2,5) (3,4) (4,3) (5,2) (6,1) | 6/36 = 1/6 |
| Sum is 8 | (2,6) (3,5) (4,4) (5,3) (6,2) | 5/36 |
| At least one six | 6 + 6 − 1 (double six counted once) | 11/36 |

The tools for bigger counts:

| Tool | Formula | Example |
|---|---|---|
| Orderings of n items | n! | 5! = 120 |
| Ordered picks of k from n | n!/(n−k)! | 52 × 51 = 2,652 |
| Unordered picks | C(n, k) = n!/(k!(n−k)!) | C(52, 2) = 1,326, C(52, 5) = 2,598,960 |
| Words with repeated letters | divide by the repeats | MISSISSIPPI: 11!/(4!·4!·2!) = 34,650 |
| n identical items into k boxes | C(n+k−1, k−1), or C(n−1, k−1) if no box is empty | 5 into 3: C(7, 2) = 21 |

You can count in order or without order, as long as you are consistent. Two aces from a deck: (4/52) × (3/51) = 1/221, the same as C(4, 2)/C(52, 2) = 6/1,326.

## "At least one" and the complement

Counting "none" is usually easier. P(at least one) = 1 − P(none).

Four dice with no six: (5/6)⁴ = 625/1,296. So at least one six is 671/1,296, about 0.52. Adding 1/6 four times would give 4/6, which double-counts rolls with two or more sixes.

Same idea: the product of three dice is odd only if all three are odd, (1/2)³ = 1/8. So the product is even with probability 7/8.

## Dependence

Independent events multiply. Draws without replacement are not independent.

- Two hearts, card put back: (1/4) × (1/4) = 1/16.
- Two hearts, card kept: (13/52) × (12/51) = 1/17.

Two traps:

- **Mutually exclusive is not independent.** If A rules out B, knowing A happened tells you B did not.
- **Uncorrelated is not independent.** Let X be −1, 0 or 1 with equal chance and Y = X². Their covariance is 0, but Y is fully decided by X.

## Conditioning

Conditioning means throwing away the outcomes the new information rules out, then counting again: P(A | B) = P(A and B) / P(B).

- Two dice sum to 8. That leaves 5 outcomes. Two of them, (3, 5) and (5, 3), contain a 3, so P(a 3 shows | sum is 8) = 2/5.
- Two children, at least one is a boy. That leaves BB, BG, GB, so P(both boys) = 1/3.
- Two children, the older is a boy. That leaves BB, BG, so P(both boys) = 1/2.

## Bayes with counts

Bayes' rule is easier with a crowd of people than with formulas. Picture 10,000 people. A disease affects 1% of them. A test catches 99% of sick people and wrongly flags 5% of healthy people.

```mermaid
flowchart LR
  all[10,000 people] --> sick[100 sick]
  all --> well[9,900 well]
  sick --> tp[99 test positive]
  well --> fp[495 test positive]
```

That is 99 + 495 = 594 positive tests, and only 99 belong to sick people. So P(sick | positive) = 99/594 = 1/6. The 99% is the chance a sick person tests positive, not the chance a positive result means you are sick.

More examples of the same counting:

| Setup | Working | Answer |
|---|---|---|
| Pick a fair coin or a coin with P(heads) = 3/4. You see heads. Biased coin? | (1/2 × 3/4) / (1/2 × 1/2 + 1/2 × 3/4) = (3/8)/(5/8) | 3/5 |
| 1 two-headed coin in a jar of 1,000. Ten heads in a row. Two-headed? | 1 × 1 / (1 + 999/1,024) = 1,024/2,023 | ≈ 0.506 |
| Same, jar of 100 | 1,024/(1,024 + 99) | ≈ 0.912 |
| Box A: 2 red, 1 blue. Box B: 1 red, 3 blue. Pick a box at random, draw red. Box A? | (1/2 × 2/3) / (1/2 × 2/3 + 1/2 × 1/4) = (1/3)/(11/24) | 8/11 |

**Monty Hall.** If the host knows where the car is and always opens a different door with a goat, switching wins 2/3 of the time. If the host opens a door at random and it just happens to show a goat, switching wins only 1/2.
