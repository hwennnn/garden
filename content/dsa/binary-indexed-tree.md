---
title: Binary Indexed Tree
tags: [dsa]
date: 2026-10-26
aliases: [Fenwick tree, BIT]
description: "A Fenwick tree answers a prefix sum and a point update in O(log n) by adding or subtracting the lowest set bit."
---

A **binary indexed tree**, or Fenwick tree, is an array that gives you prefix sums and single-element updates in O(log n) each. It is smaller and simpler than a [[Segment Tree]], so it is the usual pick when you only need sums.

## What each cell covers

The tree is 1-indexed. Cell `i` stores the sum of a block that ends at `i`. The block length is the lowest set bit of `i`, which you get with `i & -i`.

| Cell | Lowest set bit | Covers |
|---|---|---|
| 1 | 1 | 1 |
| 2 | 2 | 1–2 |
| 3 | 1 | 3 |
| 4 | 4 | 1–4 |
| 6 | 2 | 5–6 |
| 8 | 8 | 1–8 |

## The two walks

To read the prefix sum up to `i`, add cell `i`, then subtract the lowest bit and repeat. For `i = 7` you visit 7, 6, 4: blocks 7, 5–6 and 1–4.

To add to element `i`, update cell `i`, then add the lowest bit and repeat. Updating element 3 touches 3, 4, 8, every block that contains it.

```python
class BIT:
    def __init__(self, n):
        self.t = [0] * (n + 1)
    def add(self, i, d):
        while i < len(self.t):
            self.t[i] += d
            i += i & -i
    def prefix(self, i):
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s
```

A range sum `[l, r]` is `prefix(r) - prefix(l - 1)`. Space is O(n).

## Limits

A Fenwick tree cannot answer min or max over an arbitrary range, because you can't "subtract" a min. Use a segment tree for that, or for general range updates.

## Going further

Range add with two Fenwick trees and an O(log n) k-th element search are on [[dsa/competitive-programming/range-queries|Range Query Structures]].

## Sources

- [LeetCode introduction](https://leetcode.com/discuss/general-discussion/1093346/introduction-to-fenwick-treebinary-indexed-treebit)
- [HackerEarth](https://www.hackerearth.com/practice/notes/binary-indexed-tree-or-fenwick-tree/)
- [cp-algorithms](https://cp-algorithms.com/data_structures/fenwick.html)
