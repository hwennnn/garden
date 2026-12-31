---
title: Memory Management and Garbage Collection
tags: [python, internals]
date: 2026-10-26
aliases: [GC, garbage collection]
description: CPython frees an object when its refcount hits zero, and a cycle collector handles what that misses.
---

CPython frees an object as soon as nothing refers to it, using reference counting. A separate cycle collector cleans up groups of objects that only refer to each other.

There is no manual `free`. `del x` removes the name `x`. The object dies only if that was its last reference. See [[Object Model and Data Model]] for how names bind to objects.

```mermaid
flowchart LR
  bind["bind, store, pass"] -->|+1| count["ob_refcnt"]
  drop["del, unbind, leave scope"] -->|-1| count
  count -->|hits 0| free["freed right away"]
  cycle["objects in a cycle"] --> gc["cycle collector"]
  gc --> free
```

## Reference counting

Every object carries a count, `ob_refcnt`. Binding a name, storing the object in a container or passing it as an argument adds one. Unbinding, `del`, leaving a scope or removing it from a container takes one away. At zero, `__del__` runs and the memory goes back to the allocator.

That is why a bare `open(...)` usually closes its file promptly in CPython. PyPy uses a tracing GC and frees objects later, so always use `with`.

`sys.getrefcount(x)` reads one higher than you expect, because the call itself holds a reference. Compare differences instead:

```python
import sys
x = object()
before = sys.getrefcount(x)
y = x; lst = [x, x]
print(sys.getrefcount(x) - before)  # 3
del y; lst.clear()
print(sys.getrefcount(x) - before)  # 0
```

Since 3.12, `None`, `True`, small ints and interned strings are immortal ([PEP 683](https://peps.python.org/pep-0683/)). Their count never changes, so `sys.getrefcount(None)` returns a huge fixed number.

Reference counting is also why the [[Global Interpreter Lock (GIL)|GIL]] exists. Without it, every count update would have to be atomic.

## The cycle collector

Some garbage never reaches zero. `a.other = b; b.other = a` is a cycle. So is an exception whose traceback holds the frame that holds the exception.

The collector only tracks containers such as lists, dicts and class instances. Ints and strings cannot form cycles, so they are skipped. To find garbage, it subtracts the references that come from inside the tracked set. Anything with a count left over is reachable from outside. The rest is a cycle nobody can reach, and it gets freed.

Objects live in generations 0, 1 and 2. New objects start in 0, and survivors move up and get scanned less often, because most objects die young. `gc.get_threshold()` is `(700, 10, 10)` on 3.11 and 3.12, and `(2000, 10, 10)` on 3.13 and 3.14.

3.14.0 to 3.14.4 shipped an incremental collector with two generations. It caused memory pressure in production, so 3.14.5 went back to the 3.13 collector.

`gc.disable()` only turns off the cycle collector. Reference counting keeps running. Cycles with `__del__` methods have been collectable since 3.4 ([PEP 442](https://peps.python.org/pep-0442/)).

A weak reference ([weakref](https://docs.python.org/3/library/weakref.html)) does not add to the count. Plain `list`, `dict` and `str` objects cannot be weakly referenced, but their subclasses can. `int` and `tuple` cannot, even when subclassed.

## Copies and sizes

- `copy.copy`, `dict.copy`, `lst[:]` and `lst.copy()` copy the outer container. The items inside are shared.
- `copy.deepcopy` copies everything recursively and handles cycles. It can be slow on big graphs.
- `[[0] * 3] * 3` is three references to one inner list. See [[Python Gotchas]].

`sys.getsizeof` counts only the container, not what it points at. Use `tracemalloc` or walk the objects for a full size.

A list stores 8-byte pointers to boxed objects ([[CPython Execution]]). Each float object is 24 bytes, so a list of floats costs about 32 bytes per number:

| Storage | Bytes per float |
|---|---|
| `list` of `float` | 8 (pointer) + 24 (object) = 32 |
| `array.array('d')` or NumPy | 8 |

## The small-object allocator

Objects of 512 bytes or less come from pymalloc. On 64-bit builds since 3.10 it takes 1 MiB arenas from the OS, splits them into 16 KiB pools and sorts requests into 32 size classes. An arena goes back to the OS only when it is completely empty, so a half-used arena stays allocated. `PYTHONMALLOC=malloc` turns pymalloc off. The free-threaded build uses mimalloc instead.

CPython also keeps free lists for floats, small tuples, lists and dicts. That is why `id()` values often repeat.

| | CPython | PyPy |
|---|---|---|
| Collector | Reference counting plus a cycle GC | Tracing GC |
| `__del__` | Runs when the count hits zero | Runs later |
| Bare `open(...)` | Usually closes promptly | Do not count on it |

## Sources

- [PEP 683](https://peps.python.org/pep-0683/)
- [PEP 442](https://peps.python.org/pep-0442/)
- [What's New in Python 3.14, gc](https://docs.python.org/3.14/whatsnew/3.14.html#gc)
- [gc](https://docs.python.org/3/library/gc.html)
- [weakref](https://docs.python.org/3/library/weakref.html)
- [memory management](https://docs.python.org/3/c-api/memory.html)
- [tracemalloc](https://docs.python.org/3/library/tracemalloc.html)
- [obmalloc.c](https://github.com/python/cpython/blob/main/Objects/obmalloc.c)
