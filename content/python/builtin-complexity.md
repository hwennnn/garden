---
title: Builtin Complexity
tags: [python]
date: 2026-10-26
aliases: [Big-O of built-ins]
description: Costs of common list, dict, set, deque, heap, bisect, and string operations on CPython 3.11+.
---

This page lists what common Python built-ins cost in CPython 3.11+. Pick the wrong one and an O(n) step hides inside a loop, turning a fast program into an O(n²) one. Hashing and identity rules are on [[Python Containers]].

"Amortised O(1)" means a single call can be slow (when a list grows its buffer), but the average over many calls is constant.

| Structure | Cheap (O(1)) | Watch out |
|---|---|---|
| `list` | `a[i]`, assign, `len`, `append` and `pop()` (amortised) | `insert(0, x)`, `pop(0)`, `del a[i]`, `in`, `index`, `remove` are O(n). A slice copies. `sort` is O(n log n). |
| `dict` | get, set, delete, `in` (average) | Iteration and copy are O(n). Worst case per operation is O(n). |
| `set` | add, remove, discard, `in` (average) | Union O(n+m). Intersection O(min(n, m)). |
| `deque` | append and pop at either end | `d[i]` in the middle is O(n). `rotate(k)` is O(k). |
| `heapq` | peek with `h[0]` | push and pop are O(log n). `heapify` is O(n). Removing an arbitrary item is O(n). |
| `bisect` | none | `bisect_left` / `bisect_right` are O(log n). `insort` is O(n) because the list shifts. |
| `str` | `len`, `s[i]` | `a + b` builds a new string. `in`, `find`, `split`, `join`, `replace` scan the string. Slicing copies. |

## Which one to use

- **Queue (FIFO):** use a `deque`. `list.pop(0)` shifts every element. On a 1,000,000-item list it takes about 0.3 ms per call, versus well under a microsecond for `deque.popleft()`. This matters for [[Breadth-First Search]] and a [[Sliding Window]].
- **Repeated min or max:** use `heapq`. It is a min-heap, so push `-x` to get a max-heap.
- **Membership tests:** use a `set` or `dict`. You pay memory to get average O(1) lookups.
- **Search in a sorted list:** use `bisect`. If you also insert a lot, a heap or the third-party `sortedcontainers.SortedList` is faster than `insort`.
- **Counting:** `collections.Counter` is a dict subclass, so counting is one O(n) pass.

Sorting first (O(n log n)) often makes a problem easy with [[Two Pointers]] or a greedy scan. `list.sort` is stable, and it runs in O(n) on input that is already sorted.

## Why dict and set are fast

A dict is a hash table. It hashes the key to find a slot, so lookup does not depend on size. Since Python 3.7, dicts keep insertion order.

Keys must be hashable, and equal objects must have equal hashes. A list can't be a key because it is mutable. Use a tuple of hashable items or a `frozenset` instead.

```python
seen = {}
seen[(1, 2)] = "ok"      # tuple key works
seen[[1, 2]] = "no"      # TypeError: unhashable type: 'list'
```

> [!important]
> The common slowdown is a hidden O(n) step inside a loop: `x in some_list`, `list.pop(0)`, or `s += piece` on strings. Swap in a set, a deque or `"".join(parts)`.

## Sources

- [TimeComplexity (Python wiki)](https://wiki.python.org/moin/TimeComplexity)
- [collections.deque](https://docs.python.org/3/library/collections.html#collections.deque)
- [heapq](https://docs.python.org/3/library/heapq.html)
- [bisect](https://docs.python.org/3/library/bisect.html)
