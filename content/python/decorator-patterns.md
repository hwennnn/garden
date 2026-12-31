---
title: Decorator Patterns
description: Worked decorators for optional arguments, retry with backoff, memoization and LRU eviction, run-once initialization, and class-based wrappers, with the traps in each.
tags: [python]
date: 2026-10-26
---

A decorator is a function that takes a function and returns a replacement for it. `@d` above `def f` means `f = d(f)`. `@d(args)` means `f = d(args)(f)`. Every pattern below follows from those two rewrites. The basics are on [[decorators|Decorators]].

## Optional arguments

One decorator that works as `@log_calls`, `@log_calls()`, and `@log_calls(prefix="WARNING")` checks whether it received the function. Keyword-only options keep a string from being mistaken for the function.

```python
def log_calls(func=None, *, prefix="LOG"):
    if func is None:                        # called as @log_calls(...)
        return lambda f: log_calls(f, prefix=prefix)
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        value = func(*args, **kwargs)
        print(prefix, func.__name__, args, ":", value)
        return value
    return wrapper
```

Stacking applies bottom-up and runs top-down: with `@tag("outer")` over `@tag("inner")`, definition prints `applying inner`, then `applying outer`; a call prints `enter outer`, `enter inner`, the body, `exit inner`, `exit outer`.

## Retry with backoff

```python
def retry(*, times=3, exceptions=(Exception,), delay=0.5, backoff=1.1):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            wait = delay
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions:
                    if attempt == times:
                        raise                # last failure propagates unchanged
                    time.sleep(wait)
                    wait *= backoff
        return wrapper
    return decorator
```

A function that fails with `ConnectionError` four times and succeeds on the fifth returns normally under `@retry(times=5, exceptions=(ConnectionError,))`. List only errors that are safe to repeat; retrying a write that may have committed needs an [[idempotency|idempotency key]].

## Caches and run-once

A memo cache stores each result in a dict keyed by `(args, frozenset(kwargs.items()))`, so a repeated call returns the stored value. The arguments must be hashable.

An LRU (least recently used) cache also caps its size. It pairs a hash map with a doubly linked list, so every step is O(1):

- a hit moves the entry to the front
- a miss inserts the new entry at the front
- a full cache evicts the entry at the back

A small trace with capacity 5 and a recursive `fib`:

| Call | Computed | Kept after the call |
|---|---|---|
| `fib(10)` | 11 values, 0 to 10 | keys 6 to 10 |
| `fib(12)` | only 12 and 11 | keys 8 to 12 (6 and 7 evicted) |

In real code, use `functools.lru_cache(maxsize=5)`.

Run-once initialization uses double-checked locking, so eight threads print `LOADING` once:

```python
def once(func):
    done, result, lock = False, None, threading.Lock()
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        nonlocal done, result
        if done:                  # fast path, no lock
            return result
        with lock:
            if not done:          # re-check: another thread may have finished
                result = func(*args, **kwargs)
                done = True       # set only after result is stored
        return result
    return wrapper
```

If `func` raises, `done` stays false and the next call tries again.

## Gotchas

### Recursion calls the wrong function

**Symptom:** A memoized function barely uses its cache. Only the top call is cached.

**Cause:** The body recurses into a different name, such as an undecorated copy of the function, so the inner calls skip the wrapper.

**Fix:** Recurse through the decorated name itself, for example `fib(n - 1) + fib(n - 2)` inside the decorated `fib`.

### Class decorator on a method

**Symptom:** `TypeError: A.m() missing 1 required positional argument: 'self'`.

**Cause:** A class with `__call__` (such as `CountCalls`) is not a descriptor, so the instance is never bound as `self`.

**Fix:** Use a function decorator for methods, or implement `__get__` returning `functools.partial(self.__call__, obj)`.

### Validation that accepts booleans

**Symptom:** A property setter that requires `isinstance(count, int) and count > 0` accepts `True`.

**Cause:** `bool` subclasses `int`.

**Fix:** Check `type(count) is int`, or reject `bool` explicitly.

Related: [[function-defaults-and-closures|Function Defaults and Closures]], [[thread-safety|Thread Safety]].

## Sources

- [functools](https://docs.python.org/3/library/functools.html)
- [Descriptor guide](https://docs.python.org/3/howto/descriptor.html)
