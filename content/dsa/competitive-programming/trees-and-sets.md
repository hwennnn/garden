---
title: XOR Tries, Weighted DSU and LCA
description: "Three tree-shaped structures for hard problems: a binary trie for XOR queries, a union-find that tracks differences, and LCA by binary lifting."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

All three structures store a forest and answer a question by walking a path in it. A trie walks bits, a union-find walks up to a root, and binary lifting jumps up a rooted tree in powers of two.

```mermaid
flowchart LR
  T[XOR trie] -->|walks| B[bits, high to low]
  D[Weighted DSU] -->|walks| R[up to the set's root]
  L[Binary lifting] -->|jumps| P[2^k ancestors]
```

The basic versions are on [[dsa/trie|Trie]], [[dsa/xor-trie|XOR Trie]], [[dsa/union-find|Union Find]] and [[dsa/binary-lifting|Binary Lifting]].

## XOR trie with counts

**When:** "maximum (or minimum) XOR of x with any value in the set", with inserts and deletes, or the maximum XOR of a subarray. n up to 2·10^5 and values below 2^30.

**Idea:** store each number as a path of bits from the highest bit down. To maximise `x ^ y`, walk down and take the child with the opposite bit whenever one exists. For a subarray, store prefix XORs, because `a[l..r]` XOR equals `pre[r+1] ^ pre[l]` ([USACO Guide](https://usaco.guide/problems/cses-1655-maximum-xor-subarray/solution)). A count on each node lets you delete by walking the path again with -1.

```python
class XorTrie:
    def __init__(self, bits=30):
        self.bits = bits
        self.ch = [[0, 0]]     # node 0 is the root; child 0 means "none"
        self.cnt = [0]

    def add(self, x, d=1):     # d = -1 removes one copy
        v = 0
        for b in range(self.bits - 1, -1, -1):
            c = x >> b & 1
            if not self.ch[v][c]:
                self.ch[v][c] = len(self.cnt)
                self.ch.append([0, 0])
                self.cnt.append(0)
            v = self.ch[v][c]
            self.cnt[v] += d

    def max_xor(self, x):      # the set must not be empty
        v = res = 0
        for b in range(self.bits - 1, -1, -1):
            want = (x >> b & 1) ^ 1
            u = self.ch[v][want]
            if u and self.cnt[u]:
                res |= 1 << b
                v = u
            else:
                v = self.ch[v][want ^ 1]
        return res
```

**Pitfalls:**
- Too few bits. Values up to 10^9 need 30 bits, and up to 10^18 need 60.
- After deletes, a child can exist with count 0. Check the count, not only the pointer.
- Memory is n × bits nodes. Flat lists like these are much lighter than one object per node.

## DSU with differences (and parity)

**When:** facts arrive as "value[a] − value[b] = w" or "a and b have different colours", and you must spot the first contradiction online. n and q up to 2·10^5.

**Idea:** each node stores its offset to its parent. `find` compresses the path and adds up offsets, so every node ends up holding its offset to the root. Joining two roots sets one root's offset so the new fact holds. Parity (bipartite checks) is the same idea with XOR instead of addition ([cp-algorithms](https://cp-algorithms.com/data_structures/disjoint_set_union.html)). The `find` below is iterative, so long chains cannot hit Python's recursion limit.

```python
class WeightedDSU:
    """d[x] = value[x] - value[root of x] after find(x)."""
    def __init__(self, n):
        self.p, self.d, self.sz = list(range(n)), [0] * n, [1] * n

    def find(self, x):
        path = []
        while self.p[x] != x:
            path.append(x)
            x = self.p[x]
        for y in reversed(path):              # nearest to the root first
            if self.p[y] != x:
                self.d[y] += self.d[self.p[y]]
                self.p[y] = x
        return x

    def union(self, a, b, w):                 # add fact value[a] - value[b] = w
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return self.d[a] - self.d[b] == w  # False means contradiction
        diff = self.d[a] - self.d[b] - w      # value[rb] - value[ra]
        if self.sz[ra] < self.sz[rb]:
            ra, rb, diff = rb, ra, -diff
        self.p[rb], self.d[rb] = ra, diff
        self.sz[ra] += self.sz[rb]
        return True
```

**Pitfalls:**
- `diff` is easy to get backwards. Write the equation down once and test against brute force.
- Reading `d[x]` without calling `find(x)` first gives an offset to an old parent, not the root.

## LCA with binary lifting

**When:** many queries about paths in a tree with n up to 2·10^5: lowest common ancestor, distance between two nodes, or the k-th ancestor.

**Idea:** `up[k][v]` is the 2^k-th ancestor of v, built from `up[k-1]`. To answer a query, lift the deeper node by the depth difference bit by bit, then lift both nodes together while their ancestors differ. Setup is O(n log n) and each query is O(log n) ([cp-algorithms](https://cp-algorithms.com/graph/lca_binary_lifting.html)). The build uses BFS so deep trees do not need recursion.

```python
def build_lca(n, adj, root=0):
    up, depth = [[root] * n], [0] * n
    seen, order = [False] * n, [root]
    seen[root] = True
    for v in order:                           # BFS; order grows as we go
        for u in adj[v]:
            if not seen[u]:
                seen[u] = True
                up[0][u], depth[u] = v, depth[v] + 1
                order.append(u)
    for _ in range(max(1, (n - 1).bit_length()) - 1):
        prev = up[-1]
        up.append([prev[prev[v]] for v in range(n)])
    return up, depth

def lca(up, depth, a, b):
    if depth[a] < depth[b]:
        a, b = b, a
    diff, k = depth[a] - depth[b], 0
    while diff:
        if diff & 1:
            a = up[k][a]
        diff >>= 1
        k += 1
    if a == b:
        return a
    for k in range(len(up) - 1, -1, -1):
        if up[k][a] != up[k][b]:
            a, b = up[k][a], up[k][b]
    return up[0][a]
```

**Pitfalls:**
- Too few levels. You need 2^levels > the maximum depth, which can be n − 1 on a path.
- The root's parent must point to itself, so jumps past the root stay at the root.
- Distance is `depth[a] + depth[b] - 2 * depth[lca(a, b)]`.

> [!important]
> Write every walk as a loop. A tree with 2·10^5 nodes can be one long path, and CPython's recursion limit is 1000 by default (check `sys.getrecursionlimit()`).

## Sources

- [USACO Guide: maximum XOR subarray with a trie](https://usaco.guide/problems/cses-1655-maximum-xor-subarray/solution)
- [cp-algorithms: disjoint set union](https://cp-algorithms.com/data_structures/disjoint_set_union.html)
- [cp-algorithms: LCA with binary lifting](https://cp-algorithms.com/graph/lca_binary_lifting.html)
- [Python docs: sys.getrecursionlimit](https://docs.python.org/3/library/sys.html#sys.getrecursionlimit)
