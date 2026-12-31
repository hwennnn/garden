---
title: DP Optimizations
description: "Li Chao trees for line-shaped transitions, divide and conquer optimization and Knuth's optimization: the condition each needs and a tested template."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

A DP optimization keeps the same recurrence but skips transitions that cannot win. Each one needs a property of the cost function. If the property does not hold, the code still runs and quietly returns a wrong answer, so check the condition first.

```mermaid
flowchart TD
  R[Slow DP transition] --> Q{Shape of the transition}
  Q -- "min over j of m_j * x_i + b_j" --> L[Convex hull trick / Li Chao tree]
  Q -- "layer k from layer k-1, opt is monotone" --> D[Divide and conquer optimization]
  Q -- "interval dp i..j split at k" --> K[Knuth optimization]
```

The general method is on [[dsa/dynamic-programming|Dynamic Programming]].

## Convex hull trick and Li Chao tree

**When:** `dp[i] = min over j < i of (m[j] * x[i] + b[j])`, with n up to about 2·10^5. The O(n²) version is too slow, and each earlier state acts like a line evaluated at a point that depends on i.

**Idea:** each j adds a line `y = m[j] * x + b[j]`. A Li Chao tree is a segment tree over the x values where each node keeps the line that wins at its midpoint. Adding a line swaps it with the node's line if it wins at the midpoint, then sends the loser to the one half where it can still win. Both adding and querying walk one root-to-leaf path, so each is O(log n). It works for any functions where two of them cross at most once, not only lines ([cp-algorithms](https://cp-algorithms.com/geometry/convex_hull_trick.html)). The plain hull version needs lines added in slope order, or all lines known before any query. The Li Chao tree takes lines in any order.

```python
INF = float("inf")

class LiChao:
    """Min of lines k*x + m, queried at x = xs[i] (xs sorted, distinct)."""
    def __init__(self, xs):
        self.xs, self.n = xs, len(xs)
        self.line = [None] * (4 * self.n)

    def add(self, k, m):
        new, v, lo, hi = (k, m), 1, 0, self.n - 1
        while True:
            cur = self.line[v]
            if cur is None:
                self.line[v] = new
                return
            mid = (lo + hi) // 2
            x = self.xs[mid]
            if new[0] * x + new[1] < cur[0] * x + cur[1]:
                self.line[v], new, cur = new, cur, new
            if lo == hi:
                return
            xl, xh = self.xs[lo], self.xs[hi]
            if new[0] * xl + new[1] < cur[0] * xl + cur[1]:
                v, hi = 2 * v, mid
            elif new[0] * xh + new[1] < cur[0] * xh + cur[1]:
                v, lo = 2 * v + 1, mid + 1
            else:
                return

    def query(self, i):                       # min at xs[i]
        v, lo, hi, x, best = 1, 0, self.n - 1, self.xs[i], INF
        while self.line[v] is not None:
            k, m = self.line[v]
            best = min(best, k * x + m)
            if lo == hi:
                break
            mid = (lo + hi) // 2
            v, lo, hi = (2 * v, lo, mid) if i <= mid else (2 * v + 1, mid + 1, hi)
        return best
```

**Pitfalls:**
- For a max, insert `(-k, -m)` and negate the answer.
- Query points must be known up front to build `xs`. If not, build the tree over the full integer range instead.
- Floats in slopes or intercepts can break ties wrongly. Keep everything integer when possible.

## Divide and conquer optimization

**When:** split an array into k groups, or any layered DP `dp[g][i] = min over j < i of dp[g-1][j] + C(j, i)`, when the plain O(k n²) is too slow but O(k n log n) fits.

**Idea:** if the best split point `opt(g, i)` never decreases as i grows, compute the middle i first, then solve the left half with splits up to that opt and the right half with splits from it. Each layer costs O(n log n), so the total is O(k n log n). A cost that satisfies the quadrangle inequality `C(a, c) + C(b, d) ≤ C(a, d) + C(b, c)` for a ≤ b ≤ c ≤ d is enough for opt to be monotone ([cp-algorithms](https://cp-algorithms.com/dynamic_programming/divide-and-conquer-dp.html)). The version below uses an explicit stack.

```python
def dc_layer(prev, C, n):
    """new[i] = min over 0 <= j < i of prev[j] + C(j, i), for i in 1..n."""
    new = [INF] * (n + 1)
    todo = [(1, n, 0, n - 1)]                 # fill new[lo..hi], opt in [olo, ohi]
    while todo:
        lo, hi, olo, ohi = todo.pop()
        if lo > hi:
            continue
        mid = (lo + hi) // 2
        best, opt = INF, olo
        for j in range(olo, min(mid - 1, ohi) + 1):
            val = prev[j] + C(j, mid)
            if val < best:
                best, opt = val, j
        new[mid] = best
        todo.append((lo, mid - 1, olo, opt))
        todo.append((mid + 1, hi, opt, ohi))
    return new
```

**Pitfalls:**
- `C(j, i)` must be O(1). Precompute prefix sums so a segment cost is one subtraction.
- If opt is not monotone, the answer is silently wrong. Check on small random inputs against the O(k n²) DP.

## Knuth's optimization

**When:** interval DP `dp[i][j] = min over i ≤ k < j of dp[i][k] + dp[k+1][j] + C(i, j)`, like merging adjacent piles or building an optimal binary search tree, when n is a few thousand: O(n³) is too slow and O(n²) fits.

**Idea:** when C satisfies the quadrangle inequality and `C(b, c) ≤ C(a, d)` for a ≤ b ≤ c ≤ d, the best split obeys `opt[i][j-1] ≤ opt[i][j] ≤ opt[i+1][j]`. Searching only that window brings the total to O(n²) ([cp-algorithms](https://cp-algorithms.com/dynamic_programming/knuth-optimization.html)).

```python
def knuth(n, C):
    dp = [[0] * n for _ in range(n)]
    opt = [[i] * n for i in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            best, bk = INF, i
            for k in range(opt[i][j - 1], min(opt[i + 1][j], j - 1) + 1):
                val = dp[i][k] + dp[k + 1][j]
                if val < best:
                    best, bk = val, k
            dp[i][j], opt[i][j] = best + C(i, j), bk
    return dp[0][n - 1]
```

**Pitfalls:**
- Fill by increasing length so `opt[i][j-1]` and `opt[i+1][j]` already exist.
- The window `opt[i][j-1] .. opt[i+1][j]` assumes the split index convention above (`k` ends the left part). Shifting it by one breaks the bound.

> [!important]
> Never assume the condition. Test the fast DP against the slow one on random small inputs before trusting it.

## Sources

- [cp-algorithms: convex hull trick and Li Chao tree](https://cp-algorithms.com/geometry/convex_hull_trick.html)
- [cp-algorithms: divide and conquer DP](https://cp-algorithms.com/dynamic_programming/divide-and-conquer-dp.html)
- [cp-algorithms: Knuth's optimization](https://cp-algorithms.com/dynamic_programming/knuth-optimization.html)
- [Codeforces: dynamic programming optimizations](https://codeforces.com/blog/entry/8219)
