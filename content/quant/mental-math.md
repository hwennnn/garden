---
title: Mental Math
tags: [quant]
date: 2026-10-26
description: Break-apart products, a few fraction cycles, and the constants used in the other quantitative notes.
---

Mental math is mostly rewriting a hard product as an easy one: split a number, round it, or use a square you already know. Then check the last digit and the rough size. These are the numbers used on [[Probability]], [[Expectation]] and [[Fermi Estimation]].

## Products

| Trick | Example |
|---|---|
| Split one factor | 37 × 14 = 37 × 10 + 37 × 4 = 370 + 148 = 518 |
| Round and subtract | 58 × 99 = 5,800 − 58 = 5,742 |
| Difference of squares | 48 × 52 = 50² − 2² = 2,500 − 4 = 2,496 |
| Square near a round number | 49² = 2,500 − 100 + 1 = 2,401 |
| Square ending in 5 | 85²: 8 × 9 = 72, then append 25 → 7,225 |
| Times 25 | 64 × 25 = 6,400 / 4 = 1,600 |
| Times 11 (digits sum below 10) | 72 × 11: 7, 7+2, 2 → 792 |
| Swap a percent | 8% of 25 = 25% of 8 = 2 |
| 15% | 15% of 86 = 8.60 + 4.30 = 12.90 |

Two quick checks catch most slips:

- **Last digit.** 23 × 17 must end in 1, because 3 × 7 = 21.
- **Size.** 48 × 52 must be close to 50 × 50 = 2,500.

## Fractions

| Fraction | Decimal |
|---|---|
| 1/8, 3/8, 5/8 | 0.125, 0.375, 0.625 |
| 1/7 | 0.142857… |
| 2/7, 3/7, 5/7 | 0.285714…, 0.428571…, 0.714285… |
| 1/9 | 0.111… |
| 1/11 | 0.0909… |
| 5/36, 11/36 | ≈ 0.139, ≈ 0.306 |
| 1/221 | ≈ 0.0045 |

Sevenths are easy once you notice they all use the digits 142857 in the same cycle, just starting at a different place. Over 36 is a two-dice probability. 1/221 is the chance that two cards from a deck are both aces.

## Numbers worth knowing

| Group | Values |
|---|---|
| Squares 11² to 25² | 121, 144, 169, 196, 225, 256, 289, 324, 361, 400, 441, 484, 529, 576, 625 |
| Powers of two | 2¹⁰ = 1,024, 2¹⁶ = 65,536, 2²⁰ ≈ 1.05 million, 2³⁰ ≈ 1.07 billion |
| Roots | √2 ≈ 1.414, √3 ≈ 1.732, √10 ≈ 3.162 |
| Constants | π ≈ 3.1416, e ≈ 2.718 |
| Logs | log₁₀ 2 ≈ 0.301, log₁₀ 3 ≈ 0.477 |
| Factorials | 4! = 24, 5! = 120, 6! = 720, 7! = 5,040, 10! = 3,628,800 |

## Scientific notation

Divide the leading numbers and subtract the exponents. For example, 2.7×10⁶ / 2.5 ≈ 1.1×10⁶, and 6×10⁸ / 3×10² = 2×10⁶.
