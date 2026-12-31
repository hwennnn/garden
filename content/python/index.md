---
title: Python
tags: [python, hub]
date: 2026-10-26
aliases: [Python internals]
description: How CPython objects, refcounts, bytecode, and the GIL fit together with containers and concurrency.
---

These pages cover how CPython represents objects, runs bytecode, and shares work across threads. The collection pages help you pick a structure for a repeated operation. The concurrency pages help you pick the kind of overlap your work actually allows.

## Objects and execution

How names and object lifetimes work, and why pure-Python threads share one core.

- [[Object Model and Data Model]]: identity, type, value, and how names bind
- [[Typing]]: annotations the runtime ignores, and tools that check them
- [[Memory Management and Garbage Collection]]: refcounts and the cycle collector
- [[CPython Execution]]: source to bytecode on a stack VM
- [[Global Interpreter Lock (GIL)]]: why pure-Python threads share one core
- [[Python Gotchas]]: shared counters, integer identity, hashing, and aliased rows

## Collections and syntax

Pick the data structure or syntax that fits the operation you do most.

- [[Python Containers]]: list, dict, set, and when to pick each
- [[Builtin Complexity]]: what common operations cost
- [[Iterators and Generators]]: lazy sequences and `yield`
- [[Dataclasses]]: generated `__init__`, `repr`, and compare
- [[Decorators]]: wrapping a function and replacing it
- [[decorator-patterns|Decorator Patterns]]: optional arguments, retry, LRU caching, and run-once
- [[Function Defaults and Closures]]: late-binding and mutable defaults
- [[Python Idioms]]: heaps, bisect, counts, sorting, and exact integers
- [[Numerics]]: `int`, `float`, and `Decimal`
- [[String Formatting]]: f-strings and format specs

## Concurrency

Event loops vs OS threads, and how to cap how much work piles up.

- [[Event Loop]]: one thread that runs ready async work and resumes what was waiting
- [[Asyncio]]: concurrent I/O in Python
- [[Thread Safety]]: keeping invariants under interleaving, and why the GIL is not a data lock
- [[Bounded Worker Pool]]: capping how much work piles up
- [[Multiprocessing]]: a separate interpreter per process

## How the pieces fit

An object has an identity, a type, and a value. A name is a binding, not a box. CPython frees the object when its refcount hits zero, and scans container cycles separately. Source becomes bytecode for a stack VM. That compile step is why scope is fixed before the function runs. The GIL exists because those refcount updates are not thread-safe. It is a CPython choice, not a language rule.

```mermaid
flowchart LR
  object["object"] --> refcount["refcount"]
  refcount --> GIL["GIL"]
  source["source"] --> bytecode["bytecode"]
```

## Trade-offs

| Choice | Prefer |
|---|---|
| `is` vs `==` | Identity is for singletons; compare values with `==`. See [[Object Model and Data Model]]. |
| Refcount vs cycle GC | A zero count frees immediately; only the collector breaks cycles. See [[Memory Management and Garbage Collection]]. |
| Threads vs processes | Threads help blocking I/O; CPU-bound pure Python needs processes. See [[Global Interpreter Lock (GIL)]] and [[Multiprocessing]]. |

Python 3.15.0 came out on 9 October 2026. Version-specific claims on the internals pages link to the Python docs or PEPs.

A good reading order: the object model, then memory, execution, the GIL, the event loop, thread safety, and the gotchas.

## Sources

- [Python 3.15.0](https://www.python.org/downloads/release/python-3150/)
