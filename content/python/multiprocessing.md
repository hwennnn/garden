---
title: Multiprocessing
tags: [python]
date: 2026-10-26
description: "multiprocessing runs work in child processes, with spawn, fork, or forkserver deciding what the child inherits."
---

`multiprocessing` runs Python code in separate child processes, with an API that looks like `threading`. Each child has its own interpreter, so CPU-heavy work runs in parallel instead of waiting on the [[Global Interpreter Lock (GIL)|GIL]]. The module is not available on Android, iOS or WASI.

Use a `Pool` to run one function over many inputs. Use a `Process` plus a `Queue` when you want one child and a value back.

```python
import multiprocessing as mp

def square(x):
    return x * x

if __name__ == "__main__":
    ctx = mp.get_context("spawn")
    with ctx.Pool(4) as pool:
        print(pool.map(square, range(5)))   # [0, 1, 4, 9, 16]
```

## Start methods

A start method decides how the child is created and what it inherits from the parent.

```mermaid
flowchart TD
  P["parent process"] --> S["spawn: fresh interpreter"]
  P --> F["fork: copy of the parent"]
  P --> FS["forkserver: ask a clean helper to fork"]
```

| Method | What the child gets | Where | Default |
|---|---|---|---|
| `spawn` | Only what it needs to run the target. Slowest to start | POSIX and Windows | Windows, macOS |
| `fork` | A copy of everything in the parent | POSIX | Nowhere, since 3.14 |
| `forkserver` | A fork of a small single-threaded server | POSIX that can pass file descriptors over Unix pipes, such as Linux | Those platforms, since 3.14 |

Why did `fork` lose its default spot? Forking a process that already has threads is unsafe. The child gets a copy of every lock, including ones held by threads that don't exist in the child. Since 3.12, `fork` warns with `DeprecationWarning` when Python sees other threads. Code that still wants it must ask with `get_context("fork")` or `set_start_method("fork")`.

`forkserver` needs a writable temporary directory. Since 3.15.1, if there isn't one, the default falls back to `spawn` instead of failing with `OSError`.

## The `__main__` guard

`spawn` and `forkserver` import your main module again inside the child. If that import starts processes, the child fails with `RuntimeError`. So put the entry point, including any `set_start_method()` call, under `if __name__ == "__main__":`. Call `set_start_method()` at most once. Use `get_context()` if one program needs more than one method.

## Passing data

Send data through a `Queue`, a `Pipe` or `Pool` arguments. With `spawn`, the child never had the parent's objects. With `fork`, it has copies, which looks convenient but is exactly the hazard above.

On POSIX, `spawn` and `forkserver` also start a resource tracker. It cleans up named semaphores and `SharedMemory` segments left over when the program exits. If a process is killed by a signal, some can leak until reboot.

> [!important]
> Write multiprocessing code as if every child starts from scratch: guard `__main__`, pass data explicitly, and don't rely on `fork`.

For the in-process version of shared-state bugs, see [[Thread Safety]].

## Sources

- [multiprocessing](https://docs.python.org/3/library/multiprocessing.html)
- [Contexts and start methods](https://docs.python.org/3/library/multiprocessing.html#contexts-and-start-methods)
