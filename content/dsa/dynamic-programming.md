---
title: Dynamic Programming
tags: [dsa]
date: 2026-10-26
aliases: [DP]
description: "Dynamic programming solves a problem by saving the answers to smaller subproblems that repeat, so each one is computed only once."
---

**Dynamic programming** (DP) solves a problem by breaking it into smaller subproblems, saving each answer, and reusing it when the same subproblem comes up again. It turns an exponential search into a polynomial one whenever the subproblems overlap.

Two questions get you most of the way: what is the **state** (the smallest set of values that describes a subproblem), and what is the **transition** (how one state's answer comes from smaller ones)?

## A small example

You rob houses on a street and can't rob two neighbours. With values `[2, 7, 9, 3, 1]`, what is the most you can take?

At each house there are two choices: take it (and add the best total that skipped the previous house) or skip it (and keep the best so far).

```python
def rob(nums):
    take, skip = 0, 0
    for x in nums:
        take, skip = skip + x, max(take, skip)
    return max(take, skip)
```

It returns 12 (2 + 9 + 1). Only the last state is needed, so memory is O(1).

## Common state shapes

| Shape | State | Example |
|---|---|---|
| Prefix | index `i` | the house robber above |
| Interval | span `(l, r)` | burst balloons: add a 1 at each end, then try every balloon as the *last* one popped inside the span |
| Two strings | `(i, j)` into text and pattern | regex matching, where `*` branches into "use it again" or "skip it" |
| Partition | prefix plus parts left | weighted job scheduling: sort by end time, binary-search the last job that ends before this one starts |
| Tree | node plus a choice | rob a node or not, solved bottom-up with a DFS |

Two of these have their own pages: [[Knapsack]] (choose items under a capacity) and [[Digit DP]] (count numbers whose digits follow a rule).

## Top-down with a cache

In Python, `functools.cache` turns a recursive function into memoized DP:

```python
from functools import cache

@cache
def ways(n):            # ways to climb n stairs, 1 or 2 at a time
    return 1 if n <= 1 else ways(n - 1) + ways(n - 2)
```

> [!important]
> Cached arguments must be hashable, so pass tuples, not lists. A cache defined at import time keeps its entries between test cases; call `ways.cache_clear()` when inputs change. More in [[Python Idioms]].

Speedups for slow transitions (Li Chao tree, divide and conquer, Knuth) are on [[dsa/competitive-programming/dp-optimizations|DP Optimizations]].

## Sources

- [DP](https://proximal-nova-d42.notion.site/DP-6325fe22ed744811bd321539a059bd71)
