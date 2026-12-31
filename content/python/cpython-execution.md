---
title: CPython Execution
tags: [python, internals]
date: 2026-10-26
aliases: [bytecode, CPython compilation]
description: How CPython compiles source to bytecode and interprets that bytecode on a stack machine.
---

CPython compiles your source to bytecode, then runs that bytecode in a loop on a stack machine. So it both compiles and interprets. It never compiles ahead of time to machine code.

"Interpreted" describes this implementation, not the language. PyPy runs the same [[Python]] code with a JIT compiler.

## From source to running code

```mermaid
flowchart LR
  src["source"] --> peg["PEG parser"]
  peg --> ast["AST"]
  ast --> sym["symbol table"]
  sym --> code["code object"]
  code --> loop["eval loop in ceval.c"]
```

1. **Parse.** Since 3.9 a PEG parser ([PEP 617](https://peps.python.org/pep-0617/)) turns the source into an AST. You can see it with the `ast` module.
2. **Name scopes.** A symbol table marks each name as local, global, free (from an enclosing function) or cell. Scope is fixed here, before the function ever runs. See [[Object Model and Data Model]] for how names bind.
3. **Code object.** The compiler emits `func.__code__`, which holds the bytecode, constants, names and line tables. It also folds constant expressions such as `24 * 60`.
4. **Run.** Each call gets a frame with its locals, a value stack and an instruction pointer. The loop in `Python/ceval.c` reads one opcode at a time and dispatches on it.

You can see the folding yourself:

```python
print(compile("24 * 60", "<s>", "eval").co_consts)
# 3.11-3.13: (1440,)   3.14: (24, 1440)
```

Use `dis.dis(func)` to read bytecode. Opcode names change between versions, and bytecode is not part of the language. The [[Global Interpreter Lock (GIL)|GIL]] is checked from this loop, at function calls and loop back-edges.

## The bytecode cache

When you import a module, CPython writes `__pycache__/<module>.cpython-313.pyc`. The tag holds the interpreter version, so several versions can share a folder ([PEP 3147](https://peps.python.org/pep-3147/)). The script you run directly (`python main.py`) is not cached.

- By default a `.pyc` is fresh if the source mtime and size match. Hash-based checks also exist ([PEP 552](https://peps.python.org/pep-0552/)).
- A `.pyc` only skips parsing on the next import. The code does not run any faster.
- `PYTHONDONTWRITEBYTECODE=1` stops the writes.
- `-O` removes `assert` statements and sets `__debug__` to `False`. `-OO` also drops docstrings. So never use `assert` to check user input.

## Why it is slow

Take `a + b`. Every time it runs, the loop checks both types and picks the right add. Ints and floats are heap objects, so a list of them is an array of pointers ([[Memory Management and Garbage Collection]]). Each opcode pays for dispatch, reference count updates and pushes and pops on the value stack.

Global and attribute lookups are dict lookups unless the specializer has cached them. The GIL also keeps pure-Python threads on one core. Faster options are built-ins, NumPy or pandas, PyPy, Cython, Numba, C extensions that release the GIL, or multiple processes. Profile first.

## What changed by version

| Version | Change |
|---|---|
| 3.11 | Specializing adaptive interpreter ([PEP 659](https://peps.python.org/pep-0659/)). Hot opcodes swap to type-specific forms with inline caches and fall back if types change. Also cheaper frames and zero-cost `try`. About 25% faster than 3.10 on pyperformance, 10-60% depending on the workload. |
| 3.12 | Inlined comprehensions ([PEP 709](https://peps.python.org/pep-0709/)), immortal objects ([PEP 683](https://peps.python.org/pep-0683/)), a per-interpreter GIL in the C API ([PEP 684](https://peps.python.org/pep-0684/)). |
| 3.13 | Experimental copy-and-patch JIT ([PEP 744](https://peps.python.org/pep-0744/)), only in builds with `--enable-experimental-jit`. Experimental free-threaded build. |
| 3.14 | Official Windows and macOS binaries include the JIT, off unless `PYTHON_JIT=1`, and not for production. Free-threading becomes supported but optional ([PEP 779](https://peps.python.org/pep-0779/)). An opt-in tail-calling interpreter is about 3-5% faster. |
| 3.15 | Released 9 Oct 2026. The JIT gives a 7-8% geometric mean speedup on x86-64 Linux and is still experimental. |

> [!important]
> The speedup you can count on today is the 3.11 specializing interpreter. The JIT is still experimental and off by default.

## CPython vs PyPy

| | CPython | PyPy |
|---|---|---|
| How it runs | Bytecode interpreter with the specializer | Tracing JIT |
| Pure-Python loops | The baseline | Often several times faster |
| C extensions | What NumPy and friends target first | Compatibility layer, can be slower |
| Memory | Reference counting | Tracing GC, objects freed later |

## Sources

- [PEP 617](https://peps.python.org/pep-0617/)
- [PEP 3147](https://peps.python.org/pep-3147/)
- [PEP 552](https://peps.python.org/pep-0552/)
- [PEP 659](https://peps.python.org/pep-0659/)
- [PEP 709](https://peps.python.org/pep-0709/)
- [PEP 683](https://peps.python.org/pep-0683/)
- [PEP 684](https://peps.python.org/pep-0684/)
- [PEP 744](https://peps.python.org/pep-0744/)
- [PEP 779](https://peps.python.org/pep-0779/)
- [What's New in Python 3.11](https://docs.python.org/3/whatsnew/3.11.html)
- [What's New in Python 3.13](https://docs.python.org/3/whatsnew/3.13.html)
- [What's New in Python 3.14](https://docs.python.org/3.14/whatsnew/3.14.html)
- [What's New in Python 3.15](https://docs.python.org/3.15/whatsnew/3.15.html)
- [PEP 790, 3.15 release schedule](https://peps.python.org/pep-0790/)
- [dis](https://docs.python.org/3/library/dis.html)
