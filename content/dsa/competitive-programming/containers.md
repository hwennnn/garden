---
title: Stacks, Deques, Heaps and Ordered Sets
description: "Monotonic stacks and deques, heaps with lazy deletion, and sorted containers in Python: when each fits and a tested template."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

These containers keep a set of candidates in some order so the best one is always cheap to reach. They are the glue inside many O(n) and O(n log n) solutions.

```mermaid
flowchart LR
  A[Need the best candidate] --> B{Which ones can leave?}
  B -- only the oldest or newest --> D[Monotonic stack or deque]
  B -- any one, only the best is read --> H[Heap with lazy deletion]
  B -- any one, and you need rank or k-th --> O[Sorted list]
```

## Monotonic stack and deque

**When:** for each index you need the nearest larger or smaller value, or the max or min of every window of length k. n up to 10^6 and the answer should be O(n).

**Idea:** keep indexes whose values stay sorted. A new value pops every index it beats, because those can never be the answer again. Each index is pushed and popped once, so the whole scan is O(n). A deque adds one more rule: drop the front once it slides out of the window ([cp-algorithms](https://cp-algorithms.com/data_structures/stack_queue_modification.html)). The full table of which comparison to use is on [[dsa/monotonic-stack|Monotonic Stack]].

```python
from collections import deque

def window_max(a, k):
    dq, out = deque(), []
    for i, x in enumerate(a):
        while dq and a[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            out.append(a[dq[0]])
    return out

def sum_subarray_mins(a):
    n, st = len(a), []
    left, right = [-1] * n, [n] * n
    for i, x in enumerate(a):
        while st and a[st[-1]] >= x:
            right[st.pop()] = i          # next smaller-or-equal
        left[i] = st[-1] if st else -1   # previous strictly smaller
        st.append(i)
    return sum(a[i] * (i - left[i]) * (right[i] - i) for i in range(n))
```

**Pitfalls:**
- Ties. When counting each subarray once, one side must be strict and the other non-strict, or equal values count the same subarray twice.
- Store indexes, not values. You need the index to know when a window has passed it.

## Heaps with lazy deletion

**When:** you need the current max or min while items get removed from the middle, for example "max over the active intervals" in a sweep. n up to about 2·10^5.

**Idea:** `heapq` is a min-heap on a list and cannot delete an arbitrary item cheaply. Instead, record that the item is dead and throw it away only when it reaches the top. The Python docs use the same "mark as removed" approach ([heapq docs](https://docs.python.org/3/library/heapq.html)). For a max-heap, push `-x`.

```python
import heapq
from collections import Counter

class LazyHeap:
    def __init__(self):
        self.h, self.dead, self.size = [], Counter(), 0

    def push(self, x):
        heapq.heappush(self.h, x)
        self.size += 1

    def remove(self, x):                 # x must be in the heap
        self.dead[x] += 1
        self.size -= 1

    def _clean(self):
        while self.h and self.dead[self.h[0]]:
            self.dead[heapq.heappop(self.h)] -= 1

    def top(self):
        self._clean()
        return self.h[0]

    def pop(self):
        self._clean()
        self.size -= 1
        return heapq.heappop(self.h)
```

**Pitfalls:**
- `len(self.h)` counts dead items too. Track the live size yourself.
- Removing an item that was never pushed silently corrupts the heap later.
- Tuples compare element by element. Add a counter as the second field if the payload cannot be compared.

## Ordered set in Python

**When:** you need insert, delete, "how many values are below x" and "the k-th smallest" in one structure, online. Python's standard library has no balanced search tree for this.

**Idea:** `sortedcontainers.SortedList` keeps values sorted with add, remove, bisect and index access all about O(log n) ([SortedList docs](https://grantjenks.com/docs/sortedcontainers/sortedlist.html)). If the library is not installed, a plain list with `bisect.insort` works for small n, since its insert is O(n) ([bisect docs](https://docs.python.org/3/library/bisect.html)). If all values are known in advance, compress them and use the Fenwick `kth` from [[dsa/competitive-programming/range-queries|Range Query Structures]].

```python
from sortedcontainers import SortedList
from bisect import bisect_left, insort

s = SortedList([5, 1, 5])
s.add(3)
s.remove(5)                      # one copy; discard() if it may be missing
below = s.bisect_left(4)         # how many values are < 4
kth = s[1]                       # second smallest
in_range = list(s.irange(2, 5))  # values in [2, 5]

a = []                           # fallback: O(n) insert, fine for small n
for x in (5, 1, 5, 3):
    insort(a, x)
a.pop(bisect_left(a, 5))         # remove one copy of 5
```

**Pitfalls:**
- `SortedList.remove` raises `ValueError` when the value is missing.
- `SortedList` is a multiset. Use `SortedSet`, or check first, if duplicates must not exist.
- `irange` is inclusive on both ends by default.

> [!important]
> If only the newest or oldest candidates leave, a monotonic stack or deque gives O(n). If any item can leave and you only read the best one, use a lazy heap. Reach for a sorted list when you need ranks.

## Sources

- [cp-algorithms: minimum stack and minimum queue](https://cp-algorithms.com/data_structures/stack_queue_modification.html)
- [Python docs: heapq](https://docs.python.org/3/library/heapq.html)
- [sortedcontainers: SortedList](https://grantjenks.com/docs/sortedcontainers/sortedlist.html)
- [Python docs: bisect](https://docs.python.org/3/library/bisect.html)
