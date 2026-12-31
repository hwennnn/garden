---
title: Meet in the Middle and Sweep Line
description: "Splitting a 2^n search into two 2^(n/2) halves, and sweeping sorted events over compressed coordinates, with tested Python templates."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

Both techniques change the order in which you look at the input. Meet in the middle splits the input in two and joins the halves with sorting. A sweep line sorts events by coordinate and processes them left to right, keeping only what is "active" right now.

```mermaid
flowchart LR
  A["n ≤ 40, brute force is 2^n"] --> M[Split in halves: 2 × 2^20, sort, binary search]
  B["Intervals, rectangles or points with coordinates up to 10^9"] --> C[Compress coordinates] --> S[Sort events and sweep]
```

## Meet in the middle

**When:** n around 30 to 40 and the natural brute force is 2^n subsets. 2^40 is about 10^12, too slow. 2^20 is about 10^6, fine. Typical asks: count subsets with sum at most T, or the subset sum closest to T.

**Idea:** list every subset sum of the first half and of the second half. Sort one list. For each sum `s` on the left, binary search how many right sums are at most `T - s`. That is O(n · 2^(n/2)) instead of O(2^n) ([USACO Guide](https://usaco.guide/gold/meet-in-the-middle)).

```python
from bisect import bisect_right

def subset_sums(a):
    sums = [0]
    for x in a:
        sums += [s + x for s in sums]
    return sums

def count_subsets_at_most(a, T):
    left = subset_sums(a[:len(a) // 2])
    right = sorted(subset_sums(a[len(a) // 2:]))
    return sum(bisect_right(right, T - s) for s in left)
```

**Pitfalls:**
- Building sums by doubling a list, as above, is much faster in Python than looping over bitmasks.
- For n = 40 each half has about 10^6 sums. Sorting both and using two pointers avoids 10^6 binary searches if time is tight.
- The empty subset is counted. Subtract it if the problem wants non-empty subsets.

## Sweep line with coordinate compression

**When:** intervals, segments or rectangles with coordinates up to 10^9 but only n ≤ 2·10^5 of them. Typical asks: the most intervals overlapping at one point, total covered length, or "for each point, how many intervals contain it".

**Idea:** coordinate compression maps the distinct coordinates to 0..m−1 in sorted order, so you can index arrays and Fenwick trees by them ([USACO Guide](https://usaco.guide/silver/sorting-custom)). A sweep line then turns every interval into a start event and an end event, sorts the events, and keeps a running count or structure of what is active ([USACO Guide](https://usaco.guide/plat/sweep-line)). The template shows both: a sweep for the maximum overlap, and compression plus a [[dsa/competitive-programming/range-queries|Fenwick tree]] to count inversions.

```python
def max_overlap(intervals):                # closed intervals [l, r]
    events = []
    for l, r in intervals:
        events.append((l, 0))              # start sorts before end at the same x
        events.append((r, 1))
    events.sort()
    best = cur = 0
    for _, kind in events:
        cur += 1 if kind == 0 else -1
        best = max(best, cur)
    return best

def count_inversions(a):                   # pairs i < j with a[i] > a[j]
    rank = {v: i for i, v in enumerate(sorted(set(a)))}
    fw, inv = Fenwick(len(rank)), 0
    for seen, x in enumerate(a):
        r = rank[x]
        inv += seen - fw.prefix(r + 1)     # earlier values greater than x
        fw.add(r, 1)
    return inv
```

**Pitfalls:**
- Tie order decides closed versus half-open intervals. For half-open `[l, r)`, ends must come before starts at the same x.
- Compressing only the endpoints loses the gaps between them. When lengths matter, keep the real coordinates in `xs` and use `xs[i+1] - xs[i]` as the segment width.
- Building the rank dict from integers that a crafted test chose can be slow. See the hashing note on [[dsa/competitive-programming/strings|String Hashing, KMP and Z-Function]]. Binary search into the sorted list is a safe alternative.

> [!important]
> n ≤ 40 with subsets: split in half. Big coordinates but few objects: compress, sort the events, and sweep.

## Sources

- [USACO Guide: meet in the middle](https://usaco.guide/gold/meet-in-the-middle)
- [USACO Guide: coordinate compression](https://usaco.guide/silver/sorting-custom)
- [USACO Guide: sweep line](https://usaco.guide/plat/sweep-line)
