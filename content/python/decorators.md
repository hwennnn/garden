---
title: Decorators
tags: [python]
date: 2026-10-26
aliases: [decorator, functools.wraps]
description: A decorator takes a function and hands back a new function that wraps it, adding behavior like timing, retries or caching.
---

A decorator is a function that takes a function and returns a new one that wraps it. Writing `@timed` above `def slow()` is just shorthand for `slow = timed(slow)`.

You use decorators to add the same behavior to many functions without touching their bodies: timing, retries, logging, caching.

## A timing decorator

```python
import functools, time

def timed(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:
            print(f"{fn.__name__} took {time.perf_counter() - start:.4f}s")
    return wrapper
```

`wrapper` is a closure: it remembers `fn` from the outer call (see [[Function Defaults and Closures]]). The `finally` prints the time even if `fn` raises.

### Why `functools.wraps`?

Without it, the decorated function's `__name__` becomes `"wrapper"` and its docstring is lost. `wraps` copies the name, docstring and other metadata from `fn` onto `wrapper`, so tracebacks and help text still make sense.

## Decorators that take arguments

`@retry(3)` first calls `retry(3)`, which must return the real decorator. So it is three functions deep: arguments, then the function, then the wrapper.

```python
def retry(times):
    def decorate(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(times):
                try:
                    return fn(*args, **kwargs)
                except ConnectionError:
                    if attempt == times - 1:
                        raise
        return wrapper
    return decorate
```

A function that fails twice and then succeeds returns normally under `@retry(3)`.

## Caching with `functools.cache`

`@functools.cache` is the same as `@lru_cache(maxsize=None)`. It remembers results by argument, so a recursive `fib(30)` makes 31 real calls instead of over a million.

- Arguments must be hashable. Passing a list raises `TypeError: unhashable type: 'list'`.
- A cache on a module-level function lives for the whole process. Call `fib.cache_clear()` between tests.
- Caching does not lift the recursion limit; a deep first call can still fail (see [[Python Idioms]]).

## Stacking order

```python
@a
@b
def g(): ...
```

This is `g = a(b(g))`. The decorator closest to the function is applied first. Any class with a `__call__` method can also act as a decorator.

## Sources

- [functools](https://docs.python.org/3/library/functools.html)
- [Function definitions](https://docs.python.org/3/reference/compound_stmts.html#function-definitions)
