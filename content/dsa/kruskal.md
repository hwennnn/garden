---
title: Kruskal
tags: [dsa]
date: 2026-10-26
aliases: [minimum spanning tree]
description: "Kruskal builds a minimum spanning tree by sorting edges and uniting endpoints that sit in different sets."
---

**Kruskal's algorithm** builds a minimum spanning tree: a set of edges that connects every node with the least total weight. Picture laying cable between towns as cheaply as possible.

## How it works

Sort the edges from cheapest to most expensive. Walk the list. If an edge joins two nodes that are not yet connected, take it. If they are already connected, skip it, because it would close a cycle. [[Union Find]] answers "already connected?" in near-constant time.

## Worked example

Nodes A, B, C, D. Edges sorted by weight:

| Edge | Weight | Action |
|---|---|---|
| A–B | 1 | take |
| B–C | 2 | take |
| B–D | 3 | take |
| A–C | 4 | skip, A and C already connected |
| C–D | 5 | skip |

Total weight 6, using N−1 = 3 edges.

```python
parent = {v: v for v in nodes}
total = 0
for w, u, v in sorted(edges):
    ru, rv = find(parent, u), find(parent, v)
    if ru != rv:
        parent[ru] = rv
        total += w
```

## Cost

Sorting dominates at O(E log E), which is the same as O(E log V). The union-find work is O(E·α(V)), and α grows so slowly that it is treated as a constant. Space is O(V + E).

Sort from most to least expensive instead and the same loop builds a maximum spanning tree.

## Sources

- [cp-algorithms, Kruskal with DSU](https://cp-algorithms.com/graph/mst_kruskal_with_dsu.html)
