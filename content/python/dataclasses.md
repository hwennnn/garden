---
title: Dataclasses
tags: [python]
date: 2026-10-26
aliases: [dataclass]
description: A dataclass is a class for plain records where Python writes __init__, __repr__ and __eq__ for you.
---

A dataclass is a class for holding data where Python writes `__init__`, `__repr__` and `__eq__` for you. You list the fields with type hints and the boilerplate goes away.

```python
from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int = 0

Point(1)               # Point(x=1, y=0)
Point(1) == Point(1, 0)  # True: compared by field values
```

## Dataclass, TypedDict or plain function?

- **Dataclass**: you want a real object with named fields.
- **`TypedDict`**: the value should stay a plain dict, for example a JSON payload. It is only a hint for type checkers.
- **Plain function**: there is no state to keep between calls.

Type hints are not checked at runtime. `Point("a")` works fine. Validate outside input yourself.

## Equality and hashing

A normal dataclass compares by value, which makes it unhashable: `hash(Point(1))` raises `TypeError`. That is on purpose, since a mutable object's hash could change while it sits in a set.

Add `frozen=True` and fields become read-only, and Python generates a hash too:

```python
@dataclass(frozen=True)
class Move:
    src: str
    dst: str

len({Move("a", "b"), Move("a", "b")})  # 1: equal moves collapse
```

Frozen is shallow. A frozen record holding a list can still have that list changed, and it can't be hashed (see [[Object Model and Data Model]]). Don't use `unsafe_hash=True` to force a mutable object into a set.

If each object should be its own thing, like nodes in a graph, use `@dataclass(eq=False)`. Then two nodes with the same name are not equal, and only an object equals itself.

## Mutable defaults

A list default is rejected outright: `items: list = []` raises `ValueError` and tells you to use `default_factory`. Write this instead, so each object gets its own list:

```python
from dataclasses import field

@dataclass
class Cart:
    items: list = field(default_factory=list)
```

The same trap in plain functions is on [[Function Defaults and Closures]].

## Sources

- [dataclasses](https://docs.python.org/3/library/dataclasses.html)
