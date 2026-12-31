---
title: Python Gotchas
tags: [python, internals]
date: 2026-10-26
aliases: [Python gotchas]
description: Four common CPython surprises - lost counter updates, is vs ==, unhashable objects, and rows that share one list.
---

These four surprises all come from how CPython handles object identity, hashing and the [[Global Interpreter Lock (GIL)|GIL]]. Each one looks fine in a quick test and breaks later.

### Lost counter updates

**Symptom:** Four threads each add 1 to a shared counter 1000 times, and the total sometimes comes out under 4000.

**Cause:** `counter += 1` is three steps: load, add, store. The GIL can switch threads between them, so two threads can both read the same old value. Getting 4000 on one run is luck, not proof the code is safe.

**Fix:** Guard the update with a `threading.Lock`, or give each thread its own counter and add them up at the end. See [[Thread Safety]].

### `is` vs `==`

**Symptom:** `int("256") is int("256")` is `True`, but `int("257") is int("257")` is `False`.

**Cause:** `is` checks whether two names point to the same object. CPython keeps one shared object for each small integer from -5 to 256, so those happen to match. Bigger numbers built at runtime are separate objects. Constants in the same code block may also be merged, which makes results look random (see [[CPython Execution]]).

**Fix:** Compare values with `==`. Save `is` for singletons, like `x is None`.

### Unhashable after adding `__eq__`

**Symptom:** Putting an object in a set raises `TypeError: unhashable type: 'Price'`.

**Cause:** If a class defines `__eq__` but not `__hash__`, Python sets `__hash__` to `None` (see [[Object Model and Data Model]]).

**Fix:** Define `__hash__` from the same fields `__eq__` uses, and only if those fields never change.

### Rows that share one list

**Symptom:** You set one cell and the whole column changes.

```python
grid = [[0] * 3] * 3
grid[0][0] = 1
grid   # [[1, 0, 0], [1, 0, 0], [1, 0, 0]]
```

**Cause:** The outer `* 3` copies the reference, not the list. All three rows are the same object (see [[Memory Management and Garbage Collection]]).

**Fix:** Build each row on its own with `[[0] * 3 for _ in range(3)]`. Using `*` is only safe when the items are immutable, like the `0`s inside each row.

## Sources

- [threading](https://docs.python.org/3/library/threading.html)
- [Integer objects](https://docs.python.org/3/c-api/long.html)
- [PEP 8](https://peps.python.org/pep-0008/)
