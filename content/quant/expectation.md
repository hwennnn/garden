---
title: Expectation
tags: [quant]
date: 2026-10-26
description: Expected value as a long-run average, including linearity, waiting times, and variance.
aliases: [expected value, linearity of expectation]
---

Expected value is the long-run average of a random quantity: add up each value times its probability. A fair die pays 1 to 6, so its expected value is (1+2+3+4+5+6)/6 = 3.5. Notice 3.5 is not a face you can roll. The expected value is an average, not the most likely outcome.

Counting the outcomes themselves is on [[Probability]].

## Rules that make it easy

```
E[aX + b] = a·E[X] + b
E[X + Y]  = E[X] + E[Y]      always, even if X and Y depend on each other
E[X · Y]  = E[X] · E[Y]      only if X and Y are independent
```

The second rule is called **linearity of expectation**, and it does most of the work.

## Linearity with indicators

The trick: write a count as a sum of 0-or-1 **indicators**, one per thing that might happen. The expected value of an indicator is just its probability. So the expected count is the sum of the probabilities, and you never have to untangle how the events overlap.

**Hats.** n people get their hats back at random. Person i gets their own hat with probability 1/n. Summing over n people gives n × 1/n = 1. The expected number of matches is 1, whatever n is.

**Matching neighbours.** On a 10×10 grid, everyone rolls a die and neighbours shake hands if they match.

| Step | Count |
|---|---|
| Horizontal neighbour pairs | 10 rows × 9 = 90 |
| Vertical neighbour pairs | 10 columns × 9 = 90 |
| Chance one pair matches | 1/6 |
| Expected handshakes | 180 × 1/6 = 30 |

The same idea gives quick answers:

| Question | Working | Answer |
|---|---|---|
| Shared-birthday pairs among 30 people | C(30, 2)/365 = 435/365 | ≈ 1.19 |
| Distinct faces in 6 die rolls | 6 × (1 − (5/6)⁶) | ≈ 3.99 |
| HH windows in 10 coin flips | 9 windows × 1/4 | 2.25 |

Linearity does not give P(at least one). For that you still need the complement, 1 − P(none).

## Waiting times

If each try succeeds with probability p, you wait 1/p tries on average. A six takes 6 rolls. Heads takes 2 flips.

**All six faces.** After you have seen k faces, a new face shows up with probability (6 − k)/6. Add up the waits:

```
6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1 = 14.7 rolls
```

**Both a 1 and a 2.** The first of the two shows up with probability 2/6, so after 3 rolls on average. Then the other needs 6 more. Total: 9.

**First ace.** 4 aces split the 48 other cards into 5 equal gaps on average, each 48/5 = 9.6 cards. So the first ace sits at card 10.6 on average.

### Flipping until HH

Track how much of the pattern you have. Let E0 be the expected flips from scratch and E1 the expected flips after one head.

```mermaid
stateDiagram-v2
  [*] --> S0
  S0 --> S1: H
  S0 --> S0: T
  S1 --> Done: H
  S1 --> S0: T
```

```
E0 = 1 + 0.5·E1 + 0.5·E0
E1 = 1 + 0.5·0  + 0.5·E0
```

Solving gives E0 = 6 and E1 = 4. HT takes only 4 flips on average, because once you have an H, another H does not set you back. HHH takes 14. In general, k heads in a row takes 2^(k+1) − 2 flips.

## Gambler's ruin

A has 1 dollar, B has 2, and A wins each 1-dollar round with probability 2/3. The chance A takes all 3 dollars is 4/7. In a fair game, starting with i dollars, the chance of reaching N before 0 is i/N.

## When to stop rolling

You roll a die and may re-roll once, keeping the second roll. Re-roll only if the first roll is below the 3.5 you expect from a fresh roll. Keep 4, 5 or 6:

```
E = (4 + 5 + 6)/6 + (3/6) × 3.5 = 2.5 + 1.75 = 4.25
```

With up to three rolls, a re-roll is now worth 4.25, so keep only 5 or 6 on the first roll. The value is (5 + 6)/6 + (4/6) × 4.25 = 14/3 ≈ 4.67.

## Variance

Variance measures spread: Var(X) = E[X²] − (E[X])². Scaling multiplies it by the square, Var(aX + b) = a²·Var(X). Variances of independent quantities add.

A bet wins 2 dollars or loses 1 dollar on a fair coin.

| Quantity | Value |
|---|---|
| Mean | (2 − 1)/2 = 0.5 |
| E[X²] | (4 + 1)/2 = 2.5 |
| Variance | 2.5 − 0.25 = 2.25 |
| Standard deviation | 1.5 |

Play it 10,000 times. The mean of the total grows with n: 10,000 × 0.5 = 5,000 dollars. The standard deviation grows with √n: 1.5 × 100 = 150 dollars. A small edge repeated many times wins out over the noise.

> [!important]
> Doubling one bet and making two independent bets are not the same risk. Var(2X) = 4·Var(X), but two independent copies give only 2·Var(X).
