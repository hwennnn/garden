---
title: Strongly Connected Components
tags: [dsa]
date: 2026-10-26
aliases: [Kosaraju, SCC]
description: "A strongly connected component is a group of vertices in a directed graph that can all reach each other. Kosaraju finds every one in O(V+E)."
---

A **strongly connected component** (SCC) is a group of vertices in a directed graph where every vertex can reach every other one by following the arrows. Think of one-way streets: an SCC is a neighbourhood where you can drive from any corner to any other and back.

If you squash each SCC into a single node, what is left has no cycles. That makes SCCs the usual first step before running [[Topological Sort]] or a DP on a graph that has cycles.

## Kosaraju in three steps

1. Run a depth-first search over the whole graph and record each vertex when it **finishes** (after all its neighbours are done).
2. Reverse every edge.
3. Walk the vertices in reverse finishing order. Each time you meet an unvisited vertex, run a DFS on the reversed graph from it. Everything that search reaches is one SCC.

Why it works: the vertex that finishes last sits in a "source" component. On the reversed graph, a search from there cannot leak into any other component, so it picks up exactly one SCC. Time and space are both O(V+E).

## Worked example

Take edges `0→1`, `1→2`, `2→0`, `2→3`, `3→4`, `4→3`.

```mermaid
flowchart LR
  subgraph A[SCC 0]
    0 --> 1 --> 2 --> 0
  end
  subgraph B[SCC 1]
    3 --> 4 --> 3
  end
  2 --> 3
```

Vertices 0, 1 and 2 form a cycle, so they are one SCC. Vertices 3 and 4 form another. The edge `2→3` only goes one way, so the two groups stay separate. Running Kosaraju gives labels `[0, 0, 0, 1, 1]`.

> [!important]
> Write both searches as loops with an explicit stack on large inputs. A long chain can be hundreds of thousands of vertices deep, far past Python's default recursion limit of 1000.

## Going further

A one-pass iterative Tarjan template is on [[dsa/competitive-programming/flows-and-components|Max Flow, Matching and SCC]].

## Sources

- [cp-algorithms, strongly connected components](https://cp-algorithms.com/graph/strongly-connected-components.html)
- [Programiz, strongly connected components](https://www.programiz.com/dsa/strongly-connected-components)
