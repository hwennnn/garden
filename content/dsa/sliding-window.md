---
title: Sliding Window
tags: [dsa]
date: 2026-10-26
aliases: [variable window, atMost]
description: "A sliding window moves a contiguous range across an array so each index enters and leaves once, giving O(n) answers to longest or shortest stretch questions."
---

A **sliding window** is a contiguous range `[lo, hi]` that moves across an array or string. The right end grows one step at a time, and the left end catches up when the window breaks a rule. Each index enters once and leaves once, so the scan is O(n).

Reach for it when a problem asks for the longest or shortest substring or subarray that meets a counting rule.

## Grow right, shrink left

Longest substring with at most `k` distinct characters:

```python
from collections import Counter

def longest(s, k):
    cnt, lo, best = Counter(), 0, 0
    for hi, ch in enumerate(s):
        cnt[ch] += 1
        while len(cnt) > k:          # window broke the rule
            cnt[s[lo]] -= 1
            if cnt[s[lo]] == 0:
                del cnt[s[lo]]
            lo += 1
        best = max(best, hi - lo + 1)
    return best
```

`longest("eceba", 2)` returns 3, for `"ece"`.

This needs the rule to be monotone: if a window is invalid, every bigger window that contains it is invalid too. That is what makes it safe to only ever move `lo` forward.

## Exactly k

Counting windows with *exactly* `k` distinct values is awkward directly. Count windows with *at most* `k` and subtract those with at most `k - 1`:

```python
def at_most(nums, k):
    if k < 0:
        return 0
    cnt, lo, total = Counter(), 0, 0
    for hi, x in enumerate(nums):
        cnt[x] += 1
        while len(cnt) > k:
            cnt[nums[lo]] -= 1
            if cnt[nums[lo]] == 0:
                del cnt[nums[lo]]
            lo += 1
        total += hi - lo + 1          # windows ending at hi
    return total
```

`at_most([1,2,1,2,3], 2) - at_most([1,2,1,2,3], 1)` gives 7. The same subtraction works for "subarrays of 0s and 1s that sum to exactly k".

## When the plain window fails

- **Fixed-size window max**: a deque of indexes whose values decrease gives each window's max in O(1). See [[Monotonic Stack]].
- **Negative numbers**: for the shortest subarray with sum at least `k`, adding an element can make the sum smaller, so the rule is no longer monotone. Use prefix sums with a monotonic deque instead.
