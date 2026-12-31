---
title: Max Flow, Matching and SCC
description: "Dinic's max flow with min cut, bipartite matching as a unit-capacity flow, and iterative Tarjan for strongly connected components."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

Flow algorithms answer "how much can get from s to t?" and, by the same run, "what is the cheapest set of edges to cut?". Strongly connected components shrink a directed graph into a DAG, which is often the first step before a DP or a 2-SAT check.

```mermaid
flowchart LR
  P[Assignment or cut problem] --> N[Build a flow network]
  N --> D[Dinic max flow]
  D --> M[Max matching = flow on unit edges]
  D --> C[Min cut = nodes still reachable from s]
  G[Directed graph] --> S[Tarjan SCC] --> DAG[Condensed DAG]
```

## Max flow and min cut (Dinic)

**When:** "assign workers to jobs with capacities", "remove the cheapest edges so s cannot reach t". The graph is usually small, with V in the thousands, because the general bound is O(V²E).

**Idea:** BFS from s gives every node a level. Then push flow only along edges that go one level deeper, until no such path is left (a blocking flow). Repeat until t is unreachable. The bound is O(V²E) in general and O(E√V) on unit networks such as matching graphs ([cp-algorithms](https://cp-algorithms.com/graph/dinic.html)). When it stops, the max flow equals the min cut, and the cut's s side is every node the last BFS reached ([max-flow min-cut theorem](https://en.wikipedia.org/wiki/Max-flow_min-cut_theorem)).

```python
from collections import deque

class Dinic:
    def __init__(self, n):
        self.n, self.g, self.to, self.cap = n, [[] for _ in range(n)], [], []

    def add_edge(self, u, v, c):      # edge e and its reverse e ^ 1
        for a, b, w in ((u, v, c), (v, u, 0)):
            self.g[a].append(len(self.to))
            self.to.append(b)
            self.cap.append(w)

    def _bfs(self, s, t):
        self.lv = lv = [-1] * self.n
        lv[s], q = 0, deque([s])
        while q:
            v = q.popleft()
            for e in self.g[v]:
                if self.cap[e] and lv[self.to[e]] < 0:
                    lv[self.to[e]] = lv[v] + 1
                    q.append(self.to[e])
        return lv[t] >= 0

    def _path(self, s, t, it):        # one augmenting path, no recursion
        g, to, cap, lv, path, v = self.g, self.to, self.cap, self.lv, [], s
        while v != t:
            while it[v] < len(g[v]):
                e = g[v][it[v]]
                if cap[e] and lv[to[e]] == lv[v] + 1:
                    break
                it[v] += 1
            else:                     # dead end: step back
                if not path:
                    return 0
                v = to[path.pop() ^ 1]
                it[v] += 1
                continue
            path.append(e)
            v = to[e]
        f = min(cap[e] for e in path)
        for e in path:
            cap[e] -= f
            cap[e ^ 1] += f
        return f

    def max_flow(self, s, t):
        flow = 0
        while self._bfs(s, t):
            it = [0] * self.n
            while f := self._path(s, t, it):
                flow += f
        return flow

    def min_cut_side(self):           # call after max_flow
        return [v for v in range(self.n) if self.lv[v] >= 0]
```

**Pitfalls:**
- Undirected edges need capacity c in both directions: `add_edge(u, v, c)` and `add_edge(v, u, c)`.
- Infinite capacity should be a large number, larger than any real cut, not `float("inf")` mixed with integer sums.
- A recursive DFS is the textbook version, but its depth can reach V. This one walks with an explicit path.

## Bipartite matching

**When:** pair left items with right items, each used at most once. Also the size of a minimum vertex cover in a bipartite graph, which equals the maximum matching by König's theorem ([Wikipedia](https://en.wikipedia.org/wiki/K%C5%91nig%27s_theorem_(graph_theory))).

**Idea:** add a source to every left node and every right node to a sink, all with capacity 1, and run Dinic. On this unit network Dinic runs in O(E√V) ([cp-algorithms](https://cp-algorithms.com/graph/dinic.html)), the same bound as Hopcroft–Karp ([Wikipedia](https://en.wikipedia.org/wiki/Hopcroft%E2%80%93Karp_algorithm)). Kuhn's algorithm is shorter but O(VE) ([cp-algorithms](https://cp-algorithms.com/graph/kuhn_maximum_bipartite_matching.html)).

```python
def max_matching(n_left, n_right, edges):    # edges: (left u, right v)
    s, t = n_left + n_right, n_left + n_right + 1
    d = Dinic(n_left + n_right + 2)
    for u in range(n_left):
        d.add_edge(s, u, 1)
    for v in range(n_right):
        d.add_edge(n_left + v, t, 1)
    for u, v in edges:
        d.add_edge(u, n_left + v, 1)
    return d.max_flow(s, t)
```

**Pitfalls:**
- Right-side ids must be shifted by `n_left` so they do not clash with left ids.
- To read the pairs, look for left-to-right edges whose capacity dropped to 0.

## Strongly connected components (iterative Tarjan)

**When:** a directed graph with cycles, n up to 2·10^5, and you need to collapse each cycle group to one node: 2-SAT, reachability counts, DP on the condensed DAG.

**Idea:** DFS assigns each node a discovery index and a low-link, the smallest index reachable through its subtree and back edges. A node whose low-link equals its own index is the root of a component, and everything above it on the stack belongs to that component. It runs in O(V + E). Components come out in reverse topological order of the condensed DAG ([Wikipedia](https://en.wikipedia.org/wiki/Tarjan%27s_strongly_connected_components_algorithm)). The two-pass Kosaraju version is on [[dsa/strongly-connected-components|Strongly Connected Components]].

```python
def scc(n, adj):                      # returns (count, comp id per node)
    index, low, on = [-1] * n, [0] * n, [False] * n
    comp, stack, t, c = [-1] * n, [], 0, 0
    for root in range(n):
        if index[root] != -1:
            continue
        work = [(root, 0)]
        while work:
            v, i = work.pop()
            if i == 0:
                index[v] = low[v] = t
                t += 1
                stack.append(v)
                on[v] = True
            while i < len(adj[v]):
                u = adj[v][i]
                i += 1
                if index[u] == -1:
                    work.append((v, i))
                    work.append((u, 0))
                    break
                if on[u]:
                    low[v] = min(low[v], index[u])
            else:                     # all neighbours done
                if low[v] == index[v]:
                    while True:
                        u = stack.pop()
                        on[u], comp[u] = False, c
                        if u == v:
                            break
                    c += 1
                if work:
                    p = work[-1][0]
                    low[p] = min(low[p], low[v])
    return c, comp
```

**Pitfalls:**
- Component 0 is a sink in the condensed DAG, not a source. Reverse the ids if you need topological order.
- Don't update `low` from a node that already belongs to a finished component. The `on` check stops that.

> [!important]
> When a problem says "choose", "assign" or "cut" with small capacities and V in the thousands, try modelling it as a flow before trying greedy or DP.

## Sources

- [cp-algorithms: Dinic's algorithm](https://cp-algorithms.com/graph/dinic.html)
- [Wikipedia: max-flow min-cut theorem](https://en.wikipedia.org/wiki/Max-flow_min-cut_theorem)
- [Wikipedia: König's theorem](https://en.wikipedia.org/wiki/K%C5%91nig%27s_theorem_(graph_theory))
- [Wikipedia: Hopcroft–Karp algorithm](https://en.wikipedia.org/wiki/Hopcroft%E2%80%93Karp_algorithm)
- [cp-algorithms: Kuhn's matching](https://cp-algorithms.com/graph/kuhn_maximum_bipartite_matching.html)
- [Wikipedia: Tarjan's SCC algorithm](https://en.wikipedia.org/wiki/Tarjan%27s_strongly_connected_components_algorithm)
