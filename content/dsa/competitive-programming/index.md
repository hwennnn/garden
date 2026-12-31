---
title: Competitive Programming
description: "Data structures and algorithms for hard contest problems, picked by reading the constraints, each with a tested Python template."
tags: [dsa, competitive-programming, hub]
date: 2026-11-21
aliases: [competitive programming, contest algorithms]
---

Hard contest problems usually combine a standard structure or algorithm with one new observation. The constraints tell you which structure fits before you understand the whole problem, because they set how much work per input element you can afford.

Every pattern page covers when to use it, how it works, a short tested Python template, and the bugs people usually hit.

```mermaid
flowchart TD
  C[Read the constraints] --> N{Largest input size}
  N -- "n ≤ 40" --> MITM[Meet in the middle]
  N -- "n in the thousands" --> DP[O n² DP + optimizations]
  N -- "n up to about 5·10^5" --> LOG[O n log n structures]
  N -- "k up to 10^18" --> PW[Matrix power, binary lifting]
  LOG --> RQ[Range queries]
  LOG --> GR[Graphs and flows]
  LOG --> STR[Strings]
```

## Reading the constraints

The input size bounds the time complexity. This table uses the conservative limits from the [USACO Guide](https://usaco.guide/bronze/time-comp), written for C++. Python is slower, so leave extra room.

| Constraint | Complexity that fits | Tools to try |
|---|---|---|
| n ≤ 20 | O(2^n · n) | Bitmask DP |
| n ≤ 40 | O(2^(n/2) · n) | [[dsa/competitive-programming/search-techniques\|Meet in the middle]] |
| n ≤ 400 | O(n³) | Interval DP, small flows |
| n ≤ 7500 | O(n²) | [[dsa/competitive-programming/dp-optimizations\|Knuth or divide and conquer]] on top of a slower DP |
| n ≤ 5·10^5 | O(n log n) | Segment tree, Fenwick, heaps, DSU, LCA, sweep line |
| n ≤ 5·10^6 | O(n) | Monotonic stack, KMP, Z-function, hashing |
| k ≤ 10^18 | O(log k) | Matrix power, binary lifting |

A few phrases point straight at a tool. "Add to a range, then ask for a range" means lazy propagation. "Minimum XOR with something in the set" means a binary trie. "Remove the cheapest edges so s cannot reach t" means a min cut.

## Structures

- [[dsa/competitive-programming/range-queries|Range Query Structures]]: lazy segment tree, Fenwick tree with k-th element, sparse table
- [[dsa/competitive-programming/containers|Stacks, Deques, Heaps and Ordered Sets]]: monotonic stack and deque, heaps with lazy deletion, `SortedList` and `bisect`
- [[dsa/competitive-programming/trees-and-sets|XOR Tries, Weighted DSU and LCA]]: binary trie with counts, union-find with differences, binary lifting
- [[dsa/competitive-programming/strings|String Hashing, KMP and Z-Function]]: double rolling hash with a random base, prefix function, Z-function

## Algorithms

- [[dsa/competitive-programming/flows-and-components|Max Flow, Matching and SCC]]: Dinic with min cut, matching as flow, iterative Tarjan
- [[dsa/competitive-programming/dp-optimizations|DP Optimizations]]: Li Chao tree, divide and conquer optimization, Knuth's optimization
- [[dsa/competitive-programming/math-and-games|Matrix Exponentiation and Grundy Numbers]]: linear recurrences for huge k, Sprague–Grundy
- [[dsa/competitive-programming/search-techniques|Meet in the Middle and Sweep Line]]: half-and-half subset search, events over compressed coordinates

## Python habits that matter at this level

- Use `sys.stdin.readline` (or read everything at once) instead of `input()`. On one large test, the [USACO Guide](https://usaco.guide/general/fast-io) measured 18.9 s for `input` and 2.9 s for `readline`.
- Write DFS as a loop with an explicit stack. CPython's recursion limit is 1000 by default, and a path-shaped tree can be 2·10^5 deep.
- Prefer flat lists of ints over objects per node.
- Test the fast version against a brute force on small random inputs before trusting it.

## Key trade-offs

- **Segment tree vs Fenwick**: a segment tree handles any associative operation and range updates. A Fenwick tree is shorter and faster for sums.
- **Hashing vs KMP/Z**: hashing compares any two substrings in O(1) with a tiny error chance. KMP and Z are exact but only answer prefix-shaped questions.
- **Li Chao vs plain hull**: the Li Chao tree takes lines in any order. The plain hull needs sorted slopes or all lines up front.

## Sources

- [USACO Guide: time complexity](https://usaco.guide/bronze/time-comp)
- [USACO Guide: fast I/O](https://usaco.guide/general/fast-io)
- [cp-algorithms](https://cp-algorithms.com/)
