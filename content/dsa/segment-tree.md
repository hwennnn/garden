---
title: Segment Tree
tags: [dsa]
date: 2026-10-26
description: "A segment tree answers a range query and a point update in O(log n), and it can store min or max."
---

A **segment tree** is a binary tree over an array where each node stores the answer for one slice, such as its sum or minimum. It answers a range query and updates one element in O(log n).

## How it is built

Leaves are the array elements. Each internal node combines its two children. The root covers the whole array.

```mermaid
flowchart TD
  R["0..7: min 1"] --> L["0..3: min 1"]
  R --> RR["4..7: min 3"]
  L --> L1["0..1: min 2"]
  L --> L2["2..3: min 1"]
  RR --> R1["4..5: min 3"]
  RR --> R2["6..7: min 4"]
```

That tree is over `[5, 2, 9, 1, 7, 3, 8, 4]` (leaves not shown). Each level halves the slices, so the height is O(log n).

Store it in a flat array where node `x` has children `2x` and `2x+1`. An array of length 4n is always enough. The next power of two at or above n is less than 2n, and a full tree over that many leaves has fewer than twice as many nodes.

## Query and update

A query for `[2, 5]` combines the nodes that exactly cover that slice, `2..3` and `4..5`, giving min 1. An update changes one leaf and recomputes its ancestors. Setting index 3 to 10 makes the same query return 3.

Both touch O(log n) nodes.

## Segment tree vs Fenwick tree

| | Segment tree | [[Binary Indexed Tree]] |
|---|---|---|
| Range sum | yes | yes |
| Range min or max | yes | no |
| Range updates | yes, with lazy propagation | only special cases |
| Memory and code | more | less |

## Going further

Range updates with lazy tags, and how a segment tree compares with a Fenwick tree and a sparse table, are on [[dsa/competitive-programming/range-queries|Range Query Structures]].

## Sources

- [cp-algorithms, segment tree](https://cp-algorithms.com/data_structures/segment_tree.html)
- [TopCoder's lazy-propagation article](https://www.topcoder.com/thrive/articles/range-operations-lazy-propagation)
- [a Quora answer on the 4n size](https://www.quora.com/Why-does-4-%2A-N-space-have-to-be-allocated-for-a-segment-tree-where-N-is-the-size-of-the-original-array/answer/Manohar-Reddy-Poreddy)
