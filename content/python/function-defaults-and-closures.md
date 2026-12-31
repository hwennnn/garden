---
title: Function Defaults and Closures
tags: [python]
date: 2026-10-26
aliases: [closures]
description: Default values are made once when def runs, while a closure looks up its variables only when it is called.
---

Python works out default arguments once, when the `def` line runs. A closure is different: it looks up outer variables each time it is called. Mixing up these two timings causes two classic bugs.

## Mutable default

### The list that remembers

**Symptom:** A second call sees items from the first.

```python
def add_item(x, items=[]):
    items.append(x)
    return items

add_item("a")  # ['a']
add_item("b")  # ['a', 'b']  -- surprise
```

**Cause:** The default list is created once, when the function is defined, and every call shares it.

**Fix:** Default to `None` and make a new list inside.

```python
def add_item(x, items=None):
    if items is None:
        items = []
    items.append(x)
    return items
```

Test with `is None`, not `if not items`. Otherwise a caller who passes their own empty list gets a new one back instead of theirs.

## Late binding in closures

```python
fs = [lambda: i for i in range(3)]
[f() for f in fs]   # [2, 2, 2]
```

All three lambdas share one variable `i`, and they read it only when called. By then the loop is done and `i` is 2. Freeze the current value with a default:

```python
fs = [lambda i=i: i for i in range(3)]
[f() for f in fs]   # [0, 1, 2]
```

> [!important]
> Defaults are captured at definition time. Closure variables are read at call time.

## How Python finds a name

Lookup goes local, then enclosing function, then global, then builtins. Assigning to a name anywhere in a function makes it local there. To assign to an outer name instead, declare it `nonlocal` (enclosing function) or `global` (module).

## Parameter markers

- `*args` collects extra positional arguments into a tuple.
- `**kwargs` collects extra keyword arguments into a dict.
- A bare `*` means every parameter after it must be passed by name, as in `def save(path, *, overwrite=False)`. Call sites then read `save(p, overwrite=True)`.
- A `/` means every parameter before it must be passed by position.

## Sources

- [Python programming FAQ](https://docs.python.org/3/faq/programming.html)
- [Function definitions](https://docs.python.org/3/reference/compound_stmts.html#function-definitions)
