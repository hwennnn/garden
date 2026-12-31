---
title: Python Containers
tags: [python]
date: 2026-10-26
aliases: [containers]
description: Built-in collections and a few standard-library helpers, with the operation each one is cheap at.
---

Python's built-in containers each make one kind of operation cheap. Pick the one that fits the operation you repeat most, not the one you do once. Examples assume Python 3.10 or newer. How names bind to objects, and shallow vs deep copies, are on [[Object Model and Data Model]] and [[Memory Management and Garbage Collection]].

## What each one is good at

| Structure | Use it for | Cost that bites |
|---|---|---|
| `list` | An ordered mutable sequence | Index is O(1). Append is amortized O(1). Membership and a middle insert are O(n). `pop(0)` shifts the tail. |
| `tuple` | A small fixed record | Hashable only if every element is hashable. A tuple that holds a list is not a dict key. |
| `dict` | The usual id-to-record map | Expected O(1) lookup. Iteration is insertion order, not sorted order. Pathological hashes can degrade. |
| `set` | Membership and dedupe | No application order. Do not use iteration order as a tie-break. |
| `deque` | FIFO, BFS, or a window of timestamps | Either end is O(1). Middle indexing is not list-like O(1). |
| `heapq` | Repeatedly taking the smallest | `heapify` is O(n). Push and pop are O(log n). The heap is not fully sorted. |
| `str` and `bytes` | Text versus binary | Both are immutable. `len` on a str counts code points, not user-perceived characters. |

## Traps

### `True` and `1` are the same key

`True == 1` and they hash the same, so `{1: "a", True: "b"}` ends up as `{1: "b"}`. If you need to reject bools where an int is expected, use `type(x) is int`, because `isinstance(True, int)` is `True`.

### Missing keys

`Counter()["x"]` returns `0` without adding the key. `defaultdict(list)["x"]` returns `[]` and does add the key. But `d.get("x")` on a defaultdict returns `None` and never calls the factory.

### Heap ties

If two heap entries have the same priority, Python compares the next field. When those are two different dicts, `heappush` raises `TypeError`. Put a counter between the priority and the payload, as shown on [[Python Idioms]].

### Sorting and searching

`sorted(a)` returns a new list. `a.sort()` sorts in place and returns `None`, so `a = a.sort()` loses your list. Sorts are stable, and a key like `(-score, name)` sorts score high to low and name A to Z. `bisect` finds a position in a sorted list in O(log n), but `insort` is still O(n) because the list has to shift.

### Small surprises

- Deleting keys while looping over a dict raises `RuntimeError`. Loop over `list(d)` instead.
- `zip` silently stops at the shortest input. `zip(a, b, strict=True)` raises if the lengths differ.
- `all([])` is `True` and `any([])` is `False`.
- A set's iteration order is not guaranteed. Don't use it to break ties, even if one run looks sorted.

## Sources

- [Built-in types](https://docs.python.org/3/library/stdtypes.html)
- [collections](https://docs.python.org/3/library/collections.html)
- [heapq](https://docs.python.org/3/library/heapq.html)
