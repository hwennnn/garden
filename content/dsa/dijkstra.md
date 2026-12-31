---
title: Dijkstra
tags: [dsa]
date: 2026-10-26
aliases: [Dijkstra's algorithm]
description: "Dijkstra computes shortest paths from one source when every edge weight is non-negative."
---

**Dijkstra's algorithm** finds the shortest path from one start node to every other node when no edge weight is negative. Think of it as [[Breadth-First Search]] where the queue is sorted by distance travelled so far.

## How it works

Keep a min-heap of `(distance, node)`. Pop the closest node. Its distance is now final, because any other route to it would pass through a node that is at least as far. Then try each edge out of it and push any neighbour whose distance improved.

```python
def dijkstra(g, src):
    dist = {src: 0}
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, math.inf):
            continue          # stale entry
        for v, w in g[u]:
            nd = d + w
            if nd < dist.get(v, math.inf):
                dist[v] = nd
                heapq.heappush(pq, (nd, v))
    return dist
```

## Worked example

Edges: A→B 4, A→C 1, C→B 2, C→D 5, B→D 1.

| Pop | Final distance | Updates |
|---|---|---|
| A | 0 | B = 4, C = 1 |
| C | 1 | B = 3 (via C), D = 6 |
| B | 3 | D = 4 (via B) |
| D | 4 | none |

The stale entries (B at 4, D at 6) are still in the heap and get skipped when popped.

## Why the stale check?

Python's `heapq` has no "decrease key". So you push a new entry and leave the old one in place. When an entry pops with a distance worse than the best known, you skip it.

## Cost

| Heap | Time |
|---|---|
| Binary heap with lazy entries (above) | O((V + E) log V) |
| Fibonacci heap with decrease-key | O(E + V log V) |

Space is O(V + E).

## Gotchas

### Negative edges

**Symptom:** wrong distances.
**Cause:** a node was finalised before a cheaper path through a negative edge was seen.
**Fix:** use [[Shortest Paths|Bellman-Ford]].

### Unweighted graphs

**Symptom:** correct but slower than needed.
**Cause:** every edge costs 1, so the heap adds nothing.
**Fix:** plain BFS is O(V + E).

## Sources

- [cp-algorithms, Dijkstra on sparse graphs](https://cp-algorithms.com/graph/dijkstra_sparse.html)
- [Wikipedia, Dijkstra's algorithm](https://en.wikipedia.org/wiki/Dijkstra%27s_algorithm)
