---
title: Iterators and Generators
tags: [python]
date: 2026-10-26
aliases: [generators]
description: An iterator produces values one at a time, and a generator function writes that iterator with yield.
---

An iterator hands out values one at a time. A generator function is the easy way to write one: each `yield` pauses the function and hands out the next value.

```python
def running_totals(nums):
    total = 0
    for n in nums:
        total += n
        yield total
```

An **iterable** (like a list or file) can give you an **iterator**, which tracks progress and raises `StopIteration` when it runs out. Calling a generator function returns a generator without running its body yet; the code runs only as you pull values from it.

Generators are one-pass: once `list(g)` drains `g`, a second `list(g)` returns `[]`, so call the function again for a fresh stream. A generator is also synchronous, not async; see [[Event Loop]] for `async def`.

## When to keep a list

Generators save memory by producing items lazily, one at a time. The trade-off is that errors surface only when you consume the failing item, and a paused generator still keeps everything it references alive ([[Memory Management and Garbage Collection]]).

- **Use a list** (or list comprehension) when you need random access, `len()`, or more than one pass.
- **Use a generator** (or generator expression) when one pass is enough and the input may be large.

With `g = running_totals([2, -1, 5])`, calling `next(g)` returns `2`, and `list(g)` returns the remaining `[1, 6]`. A fresh call gives all of `[2, 1, 6]`.

## Worked examples

### An iterator class

A custom iterator implements `__iter__` returning `self` and `__next__` returning the next item or raising `StopIteration`. Watch the boundary check: a countdown that tests `if self.count < 0` before decrementing yields `10, 9, …, 0` (eleven values), while `<= 0` stops at `1`. Once drained, it stays drained: `list(c)` consumes it, and `set(c)` right after returns `set()`.

### A generator's return value

When a generator finishes with `return value`, Python attaches `value` to `StopIteration.value`. `list(g)` catches and discards that exception, so calling `next(g)` afterward raises a fresh `StopIteration` with `value` set to `None`. To capture the return value, step a fresh generator with `next` until it stops, or use `result = yield from g` inside another generator (`yield from child()` also forwards every value the child yields).

### A coroutine-style generator

A generator can also receive values with `send`:

```python
def running_average():
    count, total, average = 0, 0, None
    try:
        while True:
            try:
                num = yield average
            except ValueError:
                continue           # g.throw(ValueError) skips a bad input
            count, total = count + 1, total + num
            average = total / count
    finally:
        print("closed")            # g.close() raises GeneratorExit here
```

Prime it with `g.send(None)` first. Then `send(10)`, `send(15)`, and `send(100)` return `10.0`, `12.5`, and `41.666…`.

### A streaming parser

Chaining generators keeps memory flat no matter how big the file is. One generator yields stripped lines from `sys.stdin` after skipping the header with `next(sys.stdin, None)`; the next splits on commas, drops rows without four fields, parses types inside `try`, and yields valid rows. Use `itertools.islice(gen, 5, 8)` to slice a generator lazily (it consumes the skipped items as it goes).

## Sources

- [Generator-iterator methods](https://docs.python.org/3/reference/expressions.html#generator-iterator-methods)
- [itertools.islice](https://docs.python.org/3/library/itertools.html#itertools.islice)
