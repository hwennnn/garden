---
title: Breadth-First Search
tags: [dsa]
date: 2026-10-26
aliases: [BFS]
description: "Breadth-first search visits an unweighted graph by increasing edge count, and the first visit is a shortest path."
---

**Breadth-first search** (BFS) explores a graph in rings: first every node one edge away, then two, then three. In an unweighted graph, the first time BFS reaches a node it has found a shortest path to it.

## How it works

Keep a queue. Pop a node from the front, push its unseen neighbours to the back. Because the queue holds nodes in order of distance, nearer nodes always come out first.

Use `collections.deque` and `popleft()`. `list.pop(0)` shifts the whole list, so it is O(n) per pop. See [[Builtin Complexity]].

```python
def bfs(grid, sr, sc):
    R, C = len(grid), len(grid[0])
    dist = {(sr, sc): 0}
    q = deque([(sr, sc)])
    while q:
        r, c = q.popleft()
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != "#" and (nr, nc) not in dist:
                dist[(nr, nc)] = dist[(r, c)] + 1
                q.append((nr, nc))
    return dist
```

On the grid `["..#", "..#", "..."]` starting at the top-left, the bottom-right cell gets distance 4. Time and space are O(V + E), which is O(R·C) on a grid.

## Mark when you enqueue

Record a node's distance when you push it, not when you pop it. Otherwise two neighbours can both push the same node before either pops it, and the queue fills with duplicates.

## Adding state

Sometimes the node is more than a position. If you may break up to `k` walls, the state is `(row, col, walls_left)`. In a word ladder, the state is the current word. BFS works the same way over these bigger states.

## When not to use BFS

- Edges with non-negative weights: use [[Dijkstra]].
- You need an order that respects dependencies: use [[Topological Sort]].

## Sources

- [cp-algorithms, breadth-first search](https://cp-algorithms.com/graph/breadth-first-search.html)
