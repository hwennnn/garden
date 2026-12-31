---
title: Graph Theory
tags: [dsa]
date: 2026-10-26
description: "A graph is a set of vertices and edges, classified by direction, weight, cycles, connectivity, and bipartiteness."
---

A **graph** is a set of vertices (nodes) joined by edges. Road maps, friend lists and task dependencies are all graphs, and most graph algorithms start by asking what kind of graph you have.

## Kinds of edges

- **Undirected:** you can walk it either way, like a two-way street.
- **Directed:** only along the arrow, like "A depends on B".
- **Weighted:** the edge carries a number, such as a distance or cost.

A **simple** graph has no self-loops and no repeated edges.

## Degree

The degree of a node is how many edges touch it. The degrees always add up to 2m for m edges, since each edge adds one to both ends. A **complete** graph joins every pair, so each node has degree N−1. A **k-regular** graph gives every node degree k.

## Connected, acyclic, tree

A graph is **connected** if there is a path between every pair. It is **acyclic** if it has no cycles. A **tree** is both, so there is exactly one path between any two nodes.

For N nodes, any two of these imply the third:

- it has N−1 edges
- it is connected
- it is acyclic

## Bipartite graphs

A graph is **bipartite** if you can split the nodes into two groups with every edge going between the groups. Think of students and the classes they take. A graph is bipartite exactly when it has no odd-length cycle.

You can check this by colouring nodes alternately with a DFS or BFS in O(V + E). If an edge ever joins two nodes of the same colour, it is not bipartite.

## Where to go next

```mermaid
flowchart LR
  G[Graph problem] --> U{Edge weights?}
  U -- none --> BFS[Breadth-First Search]
  U -- non-negative --> D[Dijkstra]
  U -- negative --> SP[Bellman-Ford]
  G --> DEP[Dependency order] --> TS[Topological Sort]
  G --> COMP[Groups in a directed graph] --> SCC[Strongly Connected Components]
```

- [[Breadth-First Search]] for unweighted shortest paths.
- [[Dijkstra]] for non-negative weights.
- [[Shortest Paths]] for negative weights and all-pairs distances.
- [[Topological Sort]] for dependency order.
- [[Strongly Connected Components]] for groups of mutually reachable nodes.
