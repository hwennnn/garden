---
title: Binary Search
tags: [dsa]
date: 2026-10-26
description: "Binary search throws away half of a sorted range at each step, so it finds a value or a boundary in O(log n) time."
---

**Binary search** finds a value, or the point where a yes/no test flips, by throwing away half of a sorted range at each step. A million items take about 20 steps. It needs O(1) extra memory, but the data must already be in order (sorting costs O(n log n)).

## Think in terms of a test

Instead of "find x", ask "where does `good(i)` first become true?" The test must be false for a prefix of the range and true for the rest:

```
index:     0  1  2  3  4   5
a:         1  3  3  5  8  13
a[i] >= 5: F  F  F  T  T   T
```

The answer is the first T, at index 3.

## First true

```python
def first_true(lo, hi, good):
    while lo < hi:
        mid = (lo + hi) // 2
        if good(mid):
            hi = mid        # mid might be the answer, keep it
        else:
            lo = mid + 1    # mid is too small, drop it
    return lo
```

`first_true(0, len(a), lambda i: a[i] >= 5)` returns 3. Searching `[0, len(a))` means it returns `len(a)` when nothing is true. This is exactly what Python's `bisect.bisect_left(a, 5)` does.

Here is the trace on the array above:

| lo | hi | mid | a[mid] >= 5? |
|---|---|---|---|
| 0 | 6 | 3 | yes, so hi = 3 |
| 0 | 3 | 1 | no, so lo = 2 |
| 2 | 3 | 2 | no, so lo = 3 |

## Last true

To find the last index where a test holds, round `mid` up with `(lo + hi + 1) // 2`, set `lo = mid` when the test holds, and `hi = mid - 1` otherwise.

> [!important]
> Rounding up is not optional. With `lo = mid` and a rounded-down `mid`, a range of two items never shrinks and the loop runs forever.

When the range is a set of possible answers (a speed, a capacity) instead of array indexes, see [[Binary Search on Answer]].

## Sources

- [Python Powerful Ultimate Binary Search Template](https://leetcode.com/discuss/general-discussion/786126/Python-Powerful-Ultimate-Binary-Search-Template.-Solved-many-problems)
- [Python bisect module](https://docs.python.org/3/library/bisect.html)
