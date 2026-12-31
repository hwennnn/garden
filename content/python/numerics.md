---
title: Numerics
tags: [python]
date: 2026-10-26
description: "Floats store binary fractions. Decimal stores decimal digits, with a per-thread precision and rounding context."
---

Python has two kinds of non-integer number. A `float` is a binary fraction, so most decimals like `0.1` are only close. A `decimal.Decimal` stores decimal digits, so `0.1` is exact. You can't add one to the other.

```mermaid
flowchart LR
  Literal[decimal literal] --> Binary[binary float]
  Text[digit string] --> Decimal[Decimal]
```

## Binary floats

Floating-point numbers are base-2 fractions. `0.625` is `0.101` in binary, so it is stored exactly. Most decimal fractions are not: `1/10` in binary is the repeating fraction `0.0001100110011...`.

On most machines today, a Python `float` is an IEEE-754 double: a 53-bit binary numerator over a power of two. For `0.1`, that stored fraction is `3602879701896397 / 2**55`, which is close to `1/10` but not equal to it. Those 53 bits mean every integer up to 2⁵³ is exact as a float, while most decimal fractions are approximated.

Python prints the shortest decimal that maps back to that stored value, so `0.1` looks exact even though `0.1` and `0.10000000000000001` store the exact same bits. Arithmetic exposes the gap:

- `1.1 + 2.2` prints `3.3000000000000003`.
- `0.1 + 0.1 + 0.1 - 0.3` prints `5.551115123125783e-17`, not zero.
- `0.1 + 0.2 == 0.3` is `False`; compare floats with `math.isclose(a, b)` instead.

Floor division and integers are on [[Python Idioms]], and printing floats is on [[String Formatting]].

## Decimal

`Decimal` stores base-10 digits and is immutable. With `Decimal`, `0.1 + 0.1 + 0.1 - 0.3` is `0.0`, and trailing zeros are kept as significance: `1.30 + 1.20` is `2.50`, `1.30 * 1.20` is `1.5600`, and `1.3 * 1.2` is `1.56`.

Arithmetic runs inside a per-thread **context** that sets precision (28 digits by default), rounding mode, exponent range, and which signals raise exceptions. Read or replace it with `getcontext()` and `setcontext()`, or change it temporarily with `localcontext()` (at precision 6, `Decimal(1) / Decimal(7)` is `Decimal('0.142857')`).

Always pass a **string** when you want the exact decimal you typed. Passing a `float` converts its binary value faithfully, so `Decimal(float('1.1'))` produces `Decimal('1.100000000000000088817841970012523233890533447265625')`, not `1.1`. Adding a `Decimal` and a `float` raises `TypeError`.

To round money, use `quantize` with an explicit rule:

- `Decimal("2.675").quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)` gives `2.68`.
- The default rule is half-to-even, so `Decimal("2.5").quantize(Decimal("1"))` gives `2`.
- Plain `round(2.675, 2)` on a float gives `2.67`, because the stored binary value sits just under `2.675`.

> [!important]
> Store money as integer cents or as a `Decimal` built from a string, never as a float.

## Sources

- [Floating-point arithmetic](https://docs.python.org/3/tutorial/floatingpoint.html)
- [decimal](https://docs.python.org/3/library/decimal.html)
