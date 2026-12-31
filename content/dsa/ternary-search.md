---
title: Ternary Search
tags: [dsa]
date: 2026-10-26
description: "Ternary search finds the lowest or highest point of a function with one valley or one peak by throwing away a third of the range each step."
---

**Ternary search** finds the minimum of a function that goes down and then up (one valley), or the maximum of one that goes up and then down (one peak). Each step throws away a third of the range.

[[Binary Search]] needs a yes/no test that flips once. Ternary search works when you can only compare two values and ask "which side is lower?".

## How it works

Pick two probes, `m1` at one third and `m2` at two thirds. For a minimum:

- If `cost(m1) <= cost(m2)`, the lowest point cannot be right of `m2`. Drop the right third.
- Otherwise it cannot be left of `m1`. Drop the left third.

For a maximum, flip the comparison. The range shrinks to 2/3 each step, so it takes O(log n) steps and O(1) extra space.

```python
def ternary_min(cost, lo, hi):      # integers, lo..hi inclusive
    while hi - lo > 2:
        m1 = lo + (hi - lo) // 3
        m2 = hi - (hi - lo) // 3
        if cost(m1) <= cost(m2):
            hi = m2 - 1
        else:
            lo = m1 + 1
    return min(range(lo, hi + 1), key=cost)
```

## Worked example

Find the minimum of `cost(x) = (x - 37)² + 5` on `0..100`.

| lo | hi | m1 | m2 | cost(m1) | cost(m2) | Keep |
|---|---|---|---|---|---|---|
| 0 | 100 | 33 | 67 | 21 | 905 | 0..66 |
| 0 | 66 | 22 | 44 | 230 | 54 | 23..66 |
| 23 | 66 | 37 | 52 | 5 | 230 | 23..51 |

After 8 steps the range is three numbers wide, and the final scan returns 37.

## Gotcha: flat stretches

**Symptom:** the search returns a point that is not the minimum.

**Cause:** the function has a flat stretch away from the bottom. When `cost(m1) == cost(m2)` there, you cannot tell which side the valley is on.

**Fix:** only use ternary search when the function strictly falls, then strictly rises. Otherwise, binary search on the slope `cost(x+1) - cost(x)` if it is monotone.

## Sources

- [cp-algorithms, ternary search](https://cp-algorithms.com/num_methods/ternary_search.html)
