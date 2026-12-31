---
title: Two Pointers
tags: [dsa]
date: 2026-10-26
description: "Two pointers walk a sorted array from both ends, or two sorted lists side by side, moving one index per step for an O(n) scan."
---

**Two pointers** keep two indexes into sorted data and move one of them per step. Each index only moves forward (or only backward), so the whole scan is O(n) instead of the O(n²) of checking every pair.

There are two common shapes: pointers that start at opposite ends and meet in the middle, and pointers that move in the same direction.

## Opposite ends

Find two numbers in a sorted array that add up to a target. Look at the sum of the two ends:

- Sum too small: the left number can't be part of any answer, so move left up.
- Sum too big: the right number can't be either, so move right down.

```python
def pair_sum(a, t):
    i, j = 0, len(a) - 1
    while i < j:
        s = a[i] + a[j]
        if s == t:
            return i, j
        if s < t:
            i += 1
        else:
            j -= 1
    return None
```

On `[1, 2, 4, 7, 11, 15]` with target 15: 1+15 is too big, 1+11 too small, 2+11 too small, 4+11 hits. It returns `(2, 4)`.

The same move shows up elsewhere:

- **3Sum**: sort, fix one number, run the pair search on the rest, and skip repeated values so you don't report the same triple twice.
- **Palindrome check**: compare the two ends and walk inward.

## Same direction

Merging two sorted lists walks each one once, so it costs O(n + m):

```python
def merge(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i]); i += 1
        else:
            out.append(b[j]); j += 1
    return out + a[i:] + b[j:]
```

Using `<=` takes from the left list on a tie, which keeps the merge stable. For more than two lists, Python's `heapq.merge` does a k-way merge.

A [[Sliding Window]] is also a same-direction pair of pointers, with the range between them treated as a window.

> [!important]
> The opposite-ends trick only works on sorted data. On unsorted input, either sort first (O(n log n)) or use a [[Hash Maps|hash map]] of values seen so far.
