---
title: Object Model and Data Model
tags: [python, internals]
date: 2026-10-26
aliases: [data model, object model]
description: Every Python value is an object with an identity, a type, and a value, and a name is a binding.
---

Every Python value is an object with three things: an identity, a type and a value. A variable name is a label bound to an object, not a box that holds it.

- **Identity** is `id(x)`. In CPython it is the memory address, and it stays fixed while the object lives ([[Memory Management and Garbage Collection]]).
- **Type** is `type(x)`. It decides which operations the object supports.
- **Value** is the data those operations read.

Functions, classes, modules and `None` are objects too. `type(type)` is `type`, and every class inherits from `object`. See [[Python]].

## Names and passing

Assignment binds another name to the same object. It never copies. Function calls work the same way, which is called pass-by-object-reference or call by sharing. So mutating an argument is visible to the caller, but rebinding the parameter is not:

```python
def mutate(xs): xs.append(4)
def rebind(xs): xs = [99]
a = [1, 2, 3]
mutate(a); rebind(a)
print(a)  # [1, 2, 3, 4]
```

For shallow vs deep copies, see [[Memory Management and Garbage Collection]].

## Mutability

| Immutable | Mutable |
|---|---|
| `int`, `float`, `complex`, `bool`, `str`, `bytes`, `tuple`, `frozenset`, `range`, `None` | `list`, `dict`, `set`, `bytearray`, most user classes |

A tuple cannot change size, but the objects inside it can still change. This one is surprising:

```python
t = ([1],)
try:
    t[0] += [2]
except TypeError as e:
    print(e)  # 'tuple' object does not support item assignment
print(t)      # ([1, 2],)
```

`t[0] += [2]` runs `t[0] = t[0].__iadd__([2])`. The in-place add on the list works, then the assignment into the tuple fails. A tuple is hashable only if everything in it is, so `hash((1, [2]))` raises `TypeError: unhashable type: 'list'`.

## Hashing

The rule is: if `a == b`, then `hash(a) == hash(b)`. The reverse need not hold, because hashes can collide. An object's hash must not change while it lives, so in practice it should depend only on immutable state.

- Define `__eq__` without `__hash__`, and Python sets `__hash__ = None`. Instances become unhashable ([[Python Gotchas]]).
- Define neither, and you inherit identity-based `__eq__` and `__hash__` from `object`.

Equal numbers hash the same, which catches people out:

```python
print({1: 'a', True: 'b', 1.0: 'c'})  # {1: 'c'}
```

`1`, `True` and `1.0` are equal keys. The first key object stays, and the last value wins. Two more CPython details: `hash(-1)` is `-2`, because `-1` signals an error in C. And `str` and `bytes` hashes change per process unless you set `PYTHONHASHSEED`. Int hashes do not.

## `is` vs `==`

| | `is` | `==` |
|---|---|---|
| Compares | Identity (same object) | Value, via `__eq__` |
| Can be overridden | No | Yes, `__eq__`, then the reflected call if it returns `NotImplemented` |
| Default | - | Identity, if no class defines `__eq__` |
| Use for | `None`, `True`, `False`, `Ellipsis`, `NotImplemented`, your own sentinels | Everything else |

[PEP 8](https://peps.python.org/pep-0008/) says to write `x is None`, not `x == None`. `[] == []` is true, but `[] is []` is false.

Never use `is` to compare values. CPython reuses some objects, which makes `is` look like it works:

- Ints from -5 to 256 are cached, so `int("256") is int("256")` is `True` but `int("257") is int("257")` is `False`.
- Equal constants in one code object are shared ([[CPython Execution]]), so `a = 1000; b = 1000` in one script can make `a is b` true.
- Identifier-like strings are interned. A string built at runtime, like `"".join(["sp", "am"])`, is `==` to `"spam"` but not `is`. `sys.intern(s)` returns the shared copy.

## Special methods are looked up on the type

Python looks up dunder methods on the type, not the instance. Setting `obj.__len__ = ...` does not change `len(obj)`.

- `__repr__` is for developers, and `__str__` falls back to it. If you write only one, write `__repr__`.
- Truth testing calls `__bool__`, then `__len__`, and is `True` if neither exists. So `if price:` is wrong when 0 is a valid price. Write `if price is not None:`.
- `if arr:` on a NumPy array with more than one element raises `ValueError` ("truth value ... is ambiguous"). Use `.any()` or `.all()`. A pandas Series raises the same error.

> [!important]
> Compare values with `==` and singletons with `is`. Never rely on interning or the small-int cache.

## Sources

- [PEP 8](https://peps.python.org/pep-0008/)
- [Python data model](https://docs.python.org/3/reference/datamodel.html)
