---
title: Typing
tags: [python]
date: 2026-10-26
description: "Type annotations document expected objects. The runtime does not enforce them; type checkers and the typing module do the rest."
---

Type annotations say what kinds of objects a function expects and returns. Python itself does not enforce them. Tools such as type checkers, editors, and linters read them. The `typing` module provides the building blocks for those hints, but it never rejects a bad call.

```mermaid
flowchart LR
  Source[annotation] --> Checker[type checker]
  Source --> Runtime[runtime ignores it]
```

## What an annotation is

Parameter and return annotations are stored with the function's definition. They don't change the code that runs the body.

```python
def surface_area_of_cube(edge_length: float) -> str:
    return f"The surface area of the cube is {6 * edge_length ** 2}."
```

`edge_length: float` says the argument should be a `float`, and `-> str` says the result should be a `str`. Pass something else and it still runs:

```python
>>> surface_area_of_cube("2")
TypeError: unsupported operand type(s) for ** or pow(): 'str' and 'int'
```

The error comes from `**` on a string, not from the annotation. What runs is plain [[Object Model and Data Model|object behavior]].

Hints can be plain classes such as `float` or `str`, or more specific forms from the `typing` module. The rules of the type system are written up in a separate specification that checkers follow, though each checker has some behavior of its own. New hints are added to `typing` often, and the `typing_extensions` package backports them to older Python versions.

## Aliases

A type alias gives a name to a hint so signatures stay short. The `type` statement (Python 3.12+) creates a `TypeAliasType`. Checkers treat the alias and the hint it names as the same.

```python
type Vector = list[float]

def scale(scalar: float, vector: Vector) -> Vector:
    return [scalar * num for num in vector]
```

`scale(2.0, [1.0, -4.2, 5.4])` passes a checker because a list of floats qualifies as a `Vector`. The alias does not create a new runtime class. At run time, `vector` is still a list, and `scalar * num` is still ordinary multiplication. [[Numerics]] is what that multiplication does when the values are floats.

Aliases help when the same long hint shows up in many signatures. They don't add a check. A wrong element in the list is still wrong: a checker can see it, the running call can't.

## What to expect from tools

An editor can flag a mismatch before the program runs, and a checker can follow annotations across modules. A clean checker run means the annotations agree with the code the checker understood. It says nothing about objects that show up at run time ([[Python Gotchas]]).

If you need a check while the program runs, write it yourself. The compiler stores annotations, but the evaluation loop never reads them ([[CPython Execution]]).

Check your Python version before using a new hint. Something in the current docs may not exist on the version you ship.

## Sources

- [typing](https://docs.python.org/3/library/typing.html)
