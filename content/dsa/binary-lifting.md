---
title: Binary Lifting
tags: [dsa]
date: 2026-10-26
aliases: [LCA]
description: "Binary lifting fills a 2^k ancestor table so a lowest common ancestor query walks the bits of the depth gap."
---

**Binary lifting** precomputes each node's 2^k-th ancestor so you can jump up a tree in O(log n) steps instead of one parent at a time. Its best-known use is finding the lowest common ancestor (LCA) of two nodes.

## The ancestor table

`up[k][v]` is the 2^k-th ancestor of `v`. Row 0 is the parent. Each later row doubles the jump: the 4th ancestor is the 2nd ancestor of the 2nd ancestor.

```python
up = [parent[:]]           # row 0, root points to itself
for k in range(1, LOG):
    prev = up[-1]
    up.append([prev[prev[v]] for v in range(n)])
```

Building it takes O(n log n) time and space. To jump up `d` levels, take one jump per set bit of `d`. Jumping 5 levels is a 4-jump plus a 1-jump.

This is the same doubling idea as [[Number Theory|binary exponentiation]], applied to ancestors instead of numbers.

## Lowest common ancestor

```mermaid
flowchart TD
  A[Root the tree, record depths] --> B[Lift the deeper node by the depth gap]
  B --> C{Same node?}
  C -- yes --> D[That node is the LCA]
  C -- no --> E[For k from high to low: jump both if their 2^k ancestors differ]
  E --> F[LCA is the parent of either node]
```

The last step works because you only jump while the ancestors differ. You stop just below the meeting point, so one more step up is the LCA. Each query is O(log n).

## Going further

An iterative Python template for LCA is on [[dsa/competitive-programming/trees-and-sets|XOR Tries, Weighted DSU and LCA]].

## Sources

- [LCA, binary lifting](https://cp-algorithms.com/graph/lca_binary_lifting.html)
- [GeeksforGeeks](https://www.geeksforgeeks.org/lca-in-a-tree-using-binary-lifting-technique/)
