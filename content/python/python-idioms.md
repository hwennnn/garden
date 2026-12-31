---
title: Python Idioms
tags: [python]
date: 2026-10-26
aliases: [heapq tie-break, Timsort]
description: Standard-library patterns for heaps, bisect, counts, sorting, recursion limits, and exact integers.
---

These are small standard-library patterns that come up again and again: heaps, binary search, counting, sorting and integer math. Algorithms that use them are under [[DSA]], and the cost of each operation is on [[Builtin Complexity]].

## Heap, bisect, and counts

`heapq` is a min-heap. Push `-x` and negate on pop for a max-heap. Tuples compare field by field. If the payload is not ordered, push `(priority, index, obj)` and increment the index. That tie-break keeps the payload out of the comparison.

`nsmallest(k, items, key=...)` keeps only k items in memory. `heapq.merge` lazily merges k sorted inputs in O(N log k) and also takes `key`. `bisect_left` is the first index with `a[i] >= x`. `bisect_right` is the first with `a[i] > x`. The count of `x` is the difference. `key=` on bisect is 3.10+.

```python
import bisect, heapq, itertools

h, tie = [], itertools.count()
heapq.heappush(h, (2, next(tie), {"job": "b"}))
heapq.heappush(h, (2, next(tie), {"job": "a"}))  # same priority: the counter decides
heapq.heappop(h)  # (2, 0, {'job': 'b'})

a = [1, 3, 3, 5]
bisect.bisect_left(a, 3)   # 1, first index with a[i] >= 3
bisect.bisect_right(a, 3)  # 3, so 3 appears 3 - 1 = 2 times
```

`Counter.most_common(k)` returns the heavy keys. Subtracting counters drops counts that fall to 0 or below. `defaultdict(list)` builds an adjacency list. `OrderedDict.move_to_end` and `popitem(last=False)` evict the least recent key.

`accumulate(a, initial=0)` is prefix sums (`initial` is 3.8+). `accumulate(a, max)` is a running max. `pairwise` is 3.10+. `groupby` needs sorted input. See [[Iterators and Generators]].

## Sort, recursion, and numbers

`list.sort` returns `None` and sorts in place. `sorted` returns a new list. Both are Timsort: stable, O(n log n), O(n) on sorted runs. Stability lets you sort by the secondary key first, then the primary. A multi-key descending number is `key=lambda p: (-p.score, p.name)`.

The default recursion limit is 1000. `setrecursionlimit` raises it. Deep recursion can still overflow the C stack. An explicit stack is the alternative for DFS.

`''.join` is O(n). Repeated `s += c` can be O(n²). CPython sometimes speeds it up, but don't rely on that. See [[String Formatting]].

Integers have arbitrary precision. There is no overflow. Big ints cost O(digits). Floats are IEEE-754 doubles. A double has a 53-bit significand, about 15 to 17 significant decimal digits. Integers are exact as floats up to 2⁵³. Prefer `math.isqrt` and `//` over a float square root or `/`.

Floor division rounds toward −∞: `-7 // 2 == -4` and `-7 % 2 == 1`. C truncation toward zero is not the same. Ceiling of a positive quotient is `-(-a // b)`. `math.inf` is the sentinel. Comparing a tuple with `None` raises `TypeError`.

Local names are faster to look up than globals. Builtins such as `sum` and `sorted` run in C. Copies with `a[:]` and `list(a)` are shallow. Nested structure needs `copy.deepcopy`. Limits of deepcopy are on [[Memory Management and Garbage Collection]].

`is` versus `==`, the small-int cache, aliased rows, and mutable defaults are on [[Python Gotchas]] and [[Function Defaults and Closures]].
