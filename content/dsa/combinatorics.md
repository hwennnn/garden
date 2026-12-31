---
title: Combinatorics
tags: [dsa]
date: 2026-10-26
aliases: [inclusion-exclusion, contribution technique]
description: "In an array of length N, the element at index i appears in (i + 1) * (N - i) subarrays, which lets you sum over all subarrays without listing them."
---

Many counting problems get easier if you flip the question: instead of looking at every subarray, ask how many subarrays each element belongs to. This is often called the **contribution technique**.

## How many subarrays contain index i?

A subarray that contains index i must start at or before i and end at or after i.

- There are `i + 1` choices for the start (indexes 0 to i).
- There are `N - i` choices for the end (indexes i to N - 1).

So the count is `(i + 1) * (N - i)`.

In `[1, 2, 3, 4]`, the value 3 sits at index 2. That gives 3 starts and 2 ends, so 6 subarrays:

```
[1,2,3]  [1,2,3,4]  [2,3]  [2,3,4]  [3]  [3,4]
```

## Using it: sum of all subarray sums

Each element adds its value once for every subarray it is in:

```python
def sum_all_subarrays(a):
    n = len(a)
    return sum(x * (i + 1) * (n - i) for i, x in enumerate(a))
```

For `[1, 2, 3, 4]` this returns 50 in O(n), and it matches adding up all 10 subarrays by hand.

## Subarrays vs subsequences

These are easy to mix up. A subarray is contiguous; a subsequence can skip elements.

| | Contains index i | Total |
|---|---|---|
| Subarrays | `(i + 1) * (N - i)` | `N * (N + 1) / 2` |
| Subsequences (non-empty) | `2^(N-1)` | `2^N - 1` |

A subsequence that contains index i is free to take or leave each of the other N - 1 elements, hence `2^(N-1)`.

The problems below use similar counting ideas: pairs with XOR in a range, and strings that can be rearranged to contain a substring. Dice and choose-k counts are on [[Probability]].

## Sources

- [Count pairs with XOR in a range](https://leetcode.com/problems/count-pairs-with-xor-in-a-range/solutions/1122495/c-with-picture/)
- [Strings that can be rearranged to contain a substring](https://leetcode.com/problems/number-of-strings-which-can-be-rearranged-to-contain-substring/solutions/4277377/time-o-log-n-combinatorics-solution-with-explanation/)
