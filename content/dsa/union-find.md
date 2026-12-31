---
title: Union Find
tags: [dsa]
date: 2026-10-26
aliases: [disjoint set, DSU]
description: "Union-find keeps elements in non-overlapping groups, answering which group an element is in and merging two groups in nearly constant time."
---

**Union-find** (also called a disjoint set union, or DSU) keeps elements in non-overlapping groups. It supports two operations:

- **find(x)**: which group is `x` in? The answer is the group's root element.
- **union(a, b)**: merge the groups of `a` and `b`.

Think of friend circles: every circle elects one leader, and two people are in the same circle if they have the same leader.

## How it works

Each element points to a parent. A root points to itself. `find` follows parents up to the root. `union` finds both roots and hangs one under the other.

Two tricks keep the trees flat:

- **Path compression** shortens the path during `find`. The loop below uses *path halving*: each step points `x` at its grandparent.
- **Union by size** hangs the smaller tree under the larger one.

```python
parent = list(range(n))
size = [1] * n

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def union(a, b):
    a, b = find(a), find(b)
    if a == b:
        return False          # already in the same group
    if size[a] < size[b]:
        a, b = b, a
    parent[b] = a
    size[a] += size[b]
    return True
```

## Worked example

With 6 elements, run `union(0,1)`, `union(2,3)`, `union(1,3)`, `union(0,2)`. The first three return `True`. The last returns `False`, because 0 and 2 are already in the group `{0, 1, 2, 3}` of size 4. Element 4 stays alone.

## How fast is it?

| Tricks used | Cost per operation |
|---|---|
| Neither | O(n) in the worst case (a long chain) |
| Union by size or rank only | O(log n) |
| Both, with path compression | O(α(n)) amortized |

α(n) is the inverse Ackermann function. It stays at 4 or below for any input you will ever store, so in practice it is constant. *Union by rank* is the same idea as size, but tracks an upper bound on tree height instead.

If the ids are not `0..n-1`, store `parent` in a dict and add a key the first time you see it.

## Where it shows up

Counting connected components while edges arrive, detecting a cycle in an undirected graph, and [[Kruskal]]'s minimum spanning tree, which unions the endpoints of each edge that is not already connected.

## Going further

A union-find that tracks differences or parity between elements is on [[dsa/competitive-programming/trees-and-sets|XOR Tries, Weighted DSU and LCA]].

## Sources

- [cp-algorithms, disjoint set union](https://cp-algorithms.com/data_structures/disjoint_set_union.html)
- [Union-Find Algorithm](https://jojozhuang.github.io/algorithm/algorithm-union-find/)
