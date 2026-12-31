---
title: Shortest Paths
tags: [dsa]
date: 2026-10-26
aliases: [Bellman-Ford, Floyd-Warshall]
description: "Bellman-Ford allows a negative edge from one start, and Floyd-Warshall fills every pair when N is small."
---

**Bellman-Ford** and **Floyd-Warshall** find shortest paths when some edge weights are negative, which [[Dijkstra]] can't handle. Bellman-Ford works from one start node. Floyd-Warshall gives the distance between every pair.

## Bellman-Ford

To "relax" an edge u→v means: if going through u is cheaper, update v's distance. Bellman-Ford relaxes every edge, N−1 times. A shortest path uses at most N−1 edges, so that is enough. If a round changes nothing, you can stop early.

```python
d = [inf] * n
d[src] = 0
for _ in range(n - 1):
    for u, v, w in edges:
        if d[u] + w < d[v]:
            d[v] = d[u] + w
```

With edges 0→1 (4), 0→2 (5), 2→1 (−3), 1→3 (2), the result is `[0, 2, 5, 4]`. The negative edge makes 0→2→1 cheaper than the direct edge.

### Negative cycles

If a cycle's total weight is negative, you can loop it forever and the "shortest" path has no bottom. Run one extra round. If any distance still drops, a negative cycle is reachable from the start.

Time is O(VE). Space is O(V).

## Floyd-Warshall

Start with a distance table: 0 on the diagonal, edge weights where edges exist, infinity elsewhere. Then for each node k, and every pair (i, j), check whether going through k is shorter.

```python
for k in range(n):
    for i in range(n):
        for j in range(n):
            d[i][j] = min(d[i][j], d[i][k] + d[k][j])
```

The loop over k must be the outermost one. Time is O(V³) and space O(V²), so it fits small graphs.

## Which one?

| Algorithm | Gives | Negative edges | Time | Space |
|---|---|---|---|---|
| [[Dijkstra]] | one start to all | no | O((V+E) log V) | O(V+E) |
| Bellman-Ford | one start to all, finds negative cycles | yes | O(VE) | O(V) |
| Floyd-Warshall | every pair | yes | O(V³) | O(V²) |

## Sources

- [cp-algorithms, Bellman-Ford](https://cp-algorithms.com/graph/bellman_ford.html)
- [cp-algorithms, Floyd-Warshall](https://cp-algorithms.com/graph/all-pair-shortest-path-floyd-warshall.html)
