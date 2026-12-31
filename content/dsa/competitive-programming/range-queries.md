---
title: Range Query Structures
description: "When to use a lazy segment tree, a Fenwick tree or a sparse table, with a tested Python template and the usual bugs for each."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

Range query structures answer "what is the sum, min or max of `a[l..r]`?" in O(log n) or O(1) instead of O(n). Which one you pick depends on two things: whether the array changes, and whether updates touch one cell or a whole range.

```mermaid
flowchart TD
  Q[Range query on an array] --> C{Does the array change?}
  C -- no --> S["Sparse table: O(1) min or max"]
  C -- yes --> U{What does an update touch?}
  U -- one cell, query is a sum --> F[Fenwick tree]
  U -- a whole range, or query is min/max --> L[Segment tree with lazy tags]
```

The basic versions are on [[dsa/segment-tree|Segment Tree]] and [[dsa/binary-indexed-tree|Binary Indexed Tree]]. This page covers the versions that harder problems need.

## Segment tree with lazy propagation

**When:** n and q up to about 2·10^5, and an update hits a whole range ("add x to `a[l..r]`", "set `a[l..r]` to x") while queries ask for a range sum, min or max. A plain segment tree would touch every cell in the range.

**Idea:** a node whose segment sits fully inside the update range takes the change itself and stores a pending tag for its children. The tag moves down one level (a "push") only when a later call needs to go below that node. Both operations stay O(log n) ([cp-algorithms](https://cp-algorithms.com/data_structures/segment_tree.html)).

```python
INF = float("inf")

class LazySegTree:
    """Range add, range min. Indexes are 0-based, bounds inclusive."""
    def __init__(self, a):
        self.size = s = 1 << max(0, (len(a) - 1).bit_length())
        self.mn = [INF] * (2 * s)
        self.lz = [0] * (2 * s)
        self.mn[s:s + len(a)] = a
        for v in range(s - 1, 0, -1):
            self.mn[v] = min(self.mn[2 * v], self.mn[2 * v + 1])

    def _apply(self, v, x):
        self.mn[v] += x
        self.lz[v] += x

    def _push(self, v):
        if self.lz[v]:
            self._apply(2 * v, self.lz[v])
            self._apply(2 * v + 1, self.lz[v])
            self.lz[v] = 0

    def update(self, l, r, x, v=1, lo=0, hi=None):
        hi = self.size - 1 if hi is None else hi
        if r < lo or hi < l:
            return
        if l <= lo and hi <= r:
            return self._apply(v, x)
        self._push(v)
        mid = (lo + hi) // 2
        self.update(l, r, x, 2 * v, lo, mid)
        self.update(l, r, x, 2 * v + 1, mid + 1, hi)
        self.mn[v] = min(self.mn[2 * v], self.mn[2 * v + 1])

    def query(self, l, r, v=1, lo=0, hi=None):
        hi = self.size - 1 if hi is None else hi
        if r < lo or hi < l:
            return INF
        if l <= lo and hi <= r:
            return self.mn[v]
        self._push(v)
        mid = (lo + hi) // 2
        return min(self.query(l, r, 2 * v, lo, mid),
                   self.query(l, r, 2 * v + 1, mid + 1, hi))
```

Recursion depth here is only about log2(n), so Python's recursion limit is not a problem.

**Pitfalls:**
- Always call `_push` before going down. Otherwise the children miss the pending change.
- Mixing tag types. "Set to x" overwrites earlier adds, so a set tag must clear the add tag, and the order of applying them matters.
- For a sum tree, a tag adds `x * length` to the node, not `x`.
- Recursive calls are slow in Python. If you only need range add with range sum, two Fenwick trees (below) do the same job with far less work.

## Fenwick tree (range tricks and k-th element)

**When:** prefix sums with point updates, where n and q are large and you want the shortest, fastest code. Also "find the k-th smallest value still present" when values are small integers or have been compressed.

**Idea:** cell `i` stores the sum of the `i & -i` cells ending at `i`. Two Fenwick trees give range add with range sum ([cp-algorithms](https://cp-algorithms.com/data_structures/fenwick.html)). To find the first prefix that reaches k, walk down the powers of two instead of binary searching over `prefix()`. That gives O(log n) instead of O(log² n) ([Codeforces tutorial](https://codeforces.com/blog/entry/61364)).

```python
class Fenwick:
    def __init__(self, n):
        self.n = n
        self.t = [0] * (n + 1)

    def add(self, i, x):              # a[i] += x, 0-based
        i += 1
        while i <= self.n:
            self.t[i] += x
            i += i & -i

    def prefix(self, i):              # a[0] + ... + a[i-1]
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s

    def kth(self, k):                 # smallest i with prefix(i + 1) >= k
        pos, step = 0, 1 << self.n.bit_length()
        while step:
            if pos + step <= self.n and self.t[pos + step] < k:
                pos += step
                k -= self.t[pos]
            step >>= 1
        return pos                    # n means "fewer than k in total"
```

**Pitfalls:**
- `kth` only works when every value is non-negative, so prefix sums never decrease.
- Watch the off-by-one between the 0-based API and the 1-based array. Keep the shift inside `add`.
- Fenwick trees do not do range min with arbitrary updates. Use a segment tree for that.

## Sparse table

**When:** the array never changes and you need many range min or max queries, say 10^6 queries on 10^5 values.

**Idea:** store the answer for every block of length 2^k. Any range `[l, r]` is covered by two blocks of length 2^k that overlap. Overlap is harmless for min and max, so a query is O(1) after O(n log n) setup. Sums do not allow overlap, so they cost O(log n) ([cp-algorithms](https://cp-algorithms.com/data_structures/sparse-table.html)).

```python
def build_sparse(a):
    sp, j = [a[:]], 1
    while 2 * j <= len(a):
        prev = sp[-1]
        sp.append([min(prev[i], prev[i + j]) for i in range(len(a) - 2 * j + 1)])
        j *= 2
    return sp

def range_min(sp, l, r):              # inclusive bounds
    k = (r - l + 1).bit_length() - 1
    return min(sp[k][l], sp[k][r - (1 << k) + 1])
```

**Pitfalls:**
- Any update means a full rebuild. Use a segment tree if values change.
- Using the overlap trick for sum, xor or count double counts the middle.
- Memory is n log n. For n = 10^6 that is about 20 million entries, a lot of memory for Python lists.

> [!important]
> Static array: sparse table. Point updates and sums: Fenwick. Range updates, or min and max with updates: lazy segment tree.

## Sources

- [cp-algorithms: segment tree](https://cp-algorithms.com/data_structures/segment_tree.html)
- [cp-algorithms: Fenwick tree](https://cp-algorithms.com/data_structures/fenwick.html)
- [Codeforces: searching a Fenwick tree in O(log n)](https://codeforces.com/blog/entry/61364)
- [cp-algorithms: sparse table](https://cp-algorithms.com/data_structures/sparse-table.html)
