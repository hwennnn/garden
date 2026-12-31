---
title: DSA
tags: [dsa, hub]
date: 2026-10-26
aliases: [algorithms, data structures]
description: "Common algorithm and data-structure patterns, grouped by the kind of problem they solve, and what each one costs."
---

These pages cover the patterns that come up again and again in algorithm problems: how to search, how to walk a graph, and which data structure makes a slow loop fast. Each page explains one pattern with a short, runnable example.

```mermaid
flowchart LR
  Search[Searching a range] --> DP[Dynamic programming]
  Graphs[Graphs] --> DP
  Structures[Data structures] --> Search
  Structures --> Graphs
```

## Searching a range

Most of these need the data sorted first, which costs O(n log n). After that, one linear scan or a log-time search is enough.

- [[Two Pointers]]: walk a sorted array from both ends, or merge two sorted lists.
- [[Sliding Window]]: the longest or shortest stretch that meets a rule.
- [[Monotonic Stack]]: the next bigger or smaller element for every index.
- [[Binary Search]]: find a value or a boundary in O(log n).
- [[Binary Search on Answer]]: guess the answer and check if it works.
- [[Ternary Search]]: the peak of a function that rises then falls.

## Graphs

Pick the shortest-path method from the edge weights: breadth-first search when every edge costs the same, Dijkstra when no weight is negative, and Bellman-Ford when one can be.

- [[Breadth-First Search]] and [[Topological Sort]] for unweighted graphs and dependency order.
- [[Dijkstra]], [[Shortest Paths]] and [[Kruskal]] for weighted graphs.
- [[Union Find]] and [[Strongly Connected Components]] for grouping nodes.
- [[Graph Theory]] for the vocabulary and the common shapes.

## Data structures and counting

- [[Hash Maps]]: O(1) average lookups, paid for with extra memory ([[Builtin Complexity]]).
- [[Trie]] and [[XOR Trie]]: prefix lookups on strings and on bits.
- [[Segment Tree]], [[Binary Indexed Tree]] and [[Binary Lifting]]: fast range and ancestor queries.
- [[Dynamic Programming]], [[Knapsack]] and [[Digit DP]]: reuse answers to smaller subproblems.
- [[Number Theory]], [[Combinatorics]] and [[Rabin-Karp]]: math and hashing tricks.

Harder contest problems are on the [[dsa/competitive-programming/index|Competitive Programming]] hub, which picks a structure from the input size.

## Key trade-offs

| Choice | Rule of thumb |
|---|---|
| Sort, then scan | O(n log n) once, then each pass is O(n) |
| Hash map vs sorted array | O(1) average lookup vs O(log n) lookup plus order |
| BFS vs Dijkstra vs Bellman-Ford | Equal weights, non-negative weights, any weights |

## Sources

- [leetcode.hwendev.com](https://leetcode.hwendev.com/)
