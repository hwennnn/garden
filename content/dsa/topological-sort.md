---
title: Topological Sort
tags: [dsa]
date: 2026-10-26
aliases: [Kahn, topo sort]
description: "A topological sort lists the nodes of a directed acyclic graph so every edge points from an earlier node to a later one."
---

A **topological sort** lists the nodes of a directed graph so every edge `a → b` has `a` before `b`. Think of getting dressed: socks before shoes, shirt before jacket.

A graph has a topological order exactly when it has no cycle. In a cycle, every node would need to come before the others, which is impossible.

## Kahn's algorithm

Count each node's incoming edges (its **indegree**). A node with indegree 0 has nothing that must come first, so it can go next. Take it, remove its outgoing edges, and repeat.

```python
from collections import deque

indeg = [0] * n
for u in range(n):
    for v in g[u]:
        indeg[v] += 1
q = deque(u for u in range(n) if indeg[u] == 0)
order = []
while q:
    u = q.popleft()
    order.append(u)
    for v in g[u]:
        indeg[v] -= 1
        if indeg[v] == 0:
            q.append(v)
```

If `order` ends up shorter than `n`, the leftover nodes are stuck on a cycle.

## Worked example

Edges `0→1`, `0→2`, `1→3`, `2→3`, `3→4`:

```mermaid
flowchart LR
  0 --> 1 --> 3
  0 --> 2 --> 3
  3 --> 4
```

Only node 0 starts at indegree 0. Taking it frees 1 and 2. Taking both frees 3, then 4. Kahn prints `[0, 1, 2, 3, 4]`. The order is not unique: `[0, 2, 1, 3, 4]` is also valid.

## DFS version

Run a DFS and append each node after all its neighbours finish, then reverse the list. On the graph above this gives `[0, 2, 1, 3, 4]`. To catch cycles, mark nodes as "in progress" while their DFS runs. Reaching an in-progress node means you found a back edge, so there is a cycle.

Both versions run in O(V+E).

## Where it shows up

Build systems ordering compile steps, course prerequisites, spreadsheet cells that depend on other cells, and recovering a letter order from a sorted list of words in an unknown alphabet.

## Sources

- [cp-algorithms, topological sorting](https://cp-algorithms.com/graph/topological-sort.html)
