---
title: Digit DP
tags: [dsa]
date: 2026-10-26
description: "Digit DP counts numbers up to n whose digits follow a rule by building the number one digit at a time, so n can be as large as 10^18."
---

**Digit DP** counts the integers from 0 to n whose digits follow some rule, without looping over every integer. It builds the number one digit at a time, left to right, so the work depends on the number of digits (about 18 for 10¹⁸), not on n itself.

To count a range `[a, b]`, compute `f(b) - f(a - 1)`.

## The tight flag

The key idea is a flag called `tight`. It is true while the digits chosen so far exactly match n's prefix. While tight, the next digit can't go above n's next digit. Once you pick a smaller digit, the number is already below n, and every later digit can be 0 to 9.

For n = 13:

```mermaid
flowchart TD
  S[start, tight] -->|1| A[1_, tight: next digit 0-3]
  S -->|0| B[0_, free: next digit 0-9]
```

## Example: count the digit 1

How many times does the digit 1 appear in all numbers from 0 to n? The state is `(index, tight, count)`, where `count` is the number of 1s chosen so far.

```python
from functools import cache

def count_ones(n):
    s = str(n)
    @cache
    def dp(i, tight, count):
        if i == len(s):
            return count
        top = int(s[i]) if tight else 9
        total = 0
        for d in range(top + 1):
            total += dp(i + 1, tight and d == top, count + (d == 1))
        return total
    return dp(0, True, 0)
```


## Extra state

Some rules care about leading zeros, for example "all digits are different". The number 7 is written as `07` here, and that leading 0 must not count as a used digit. Add an `is_leading` flag that stays true until the first non-zero digit is placed.

This is still [[Dynamic Programming]]: the state is a position in the digit string instead of an index into an array.

## Sources

- [Count the Number of Powerful Integers](https://leetcode.com/problems/count-the-number-of-powerful-integers/)
- [Count Numbers with Unique Digits](https://leetcode.com/problems/count-numbers-with-unique-digits/description)
