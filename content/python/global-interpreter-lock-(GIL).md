---
title: Global Interpreter Lock (GIL)
tags: [python, internals]
date: 2026-10-26
aliases: [GIL, the GIL]
description: A mutex on default-build CPython so one thread runs Python bytecode at a time.
---

The Global Interpreter Lock (GIL) is a mutex in default-build CPython that lets only one thread run Python bytecode at a time, per interpreter.

Python threads are real OS threads. They take turns holding the GIL to run the [[CPython Execution|eval loop]]. The lock exists because [[Memory Management and Garbage Collection|reference counting]] is not thread-safe. Making every count update atomic would slow down single-threaded code, and a wrong count means a leak or a use-after-free. C extensions can also assume no other Python code runs while they hold the GIL.

The GIL is a CPython choice, not a language rule. Jython and IronPython have no GIL. PyPy has its own.

## When the lock changes hands

A waiting thread waits up to `sys.getswitchinterval()` (5 ms by default), then asks the holder to drop the lock. The holder drops it at its next check, which happens at function calls and loop back-edges.

The lock is also released around:

- blocking I/O such as `read`, `recv`, `select` and `time.sleep`
- C code that does not touch Python objects, such as many NumPy array operations, and `hashlib` and `zlib` on large buffers

```mermaid
flowchart LR
  t1["thread A"] -->|holds| gil["GIL"]
  t2["thread B"] -.->|waits 5 ms, asks| gil
  gil --> bc["runs bytecode"]
  io["blocking I/O or GIL-free C code"] -->|releases| gil
```

## What it protects, and what it does not

The GIL keeps the interpreter's own state consistent, so built-in objects are never half-updated. A single operation that runs in C, like `list.append`, a dict store or `deque.popleft()`, acts atomic in CPython. That is an implementation detail. The threading docs still tell you to use your own locks.

`counter += 1` is three steps: load, add, store. A thread switch can land between them. The same goes for check-then-act code and paired updates ([[Python Gotchas]]). A dict lookup can also switch threads if `__hash__` or `__eq__` is written in Python ([[Object Model and Data Model]]).

A plain `+=` loop often still totals correctly on recent CPython because switches are rare. That is luck, and the free-threaded build shows the bug more often. Forcing a switch makes it visible:

```python
import threading, time
counter = 0
def unsafe(n):
    global counter
    for _ in range(n):
        tmp = counter       # read
        time.sleep(0)       # releases the GIL
        counter = tmp + 1   # may overwrite another thread's write
threads = [threading.Thread(target=unsafe, args=(1000,)) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print(counter)  # about 1000, not 4000
```

Wrap the update in a `threading.Lock` and it prints `4000`.

## Which model to pick

| Workload | Use | Why |
|---|---|---|
| I/O, moderate fan-out | threads or `ThreadPoolExecutor` | The GIL drops while a call blocks |
| I/O, huge fan-out | `asyncio` | One thread, one event loop. Nothing may block |
| CPU-bound pure Python | processes or `ProcessPoolExecutor` | Each process has its own GIL. You pay for startup and pickling |
| CPU-bound numeric | NumPy, pandas, Numba, or C/Rust that releases the GIL | The heavy work runs outside the lock |
| Parallel threads in one process | free-threaded 3.13t/3.14t, or `concurrent.interpreters` (3.14) | No shared GIL |

For I/O, threads work well: twenty 50 ms sleeps on 10 threads finish in about 0.1 s. For processes, note that 3.14 changed the default start method on Linux from `fork` to `forkserver`. macOS and Windows already used `spawn`. So guard your entry point with `if __name__ == "__main__":`. Processes share nothing unless you pass a queue or use `shared_memory`.

## The free-threaded build

| Version | Status |
|---|---|
| 3.13 | Experimental `--disable-gil` build, usually installed as `python3.13t` ([PEP 703](https://peps.python.org/pep-0703/)) |
| 3.14 | Officially supported but still optional ([PEP 779](https://peps.python.org/pep-0779/)). Single-threaded code runs about 5-10% slower |
| 3.15 | A stable ABI for free-threaded builds (`abi3t`, PEP 803). The official macOS installer includes free-threading by default |

`sys._is_gil_enabled()` tells you whether the GIL is on. Importing an extension that is not marked free-thread-safe turns the GIL back on, unless you set `PYTHON_GIL=0` or `-X gil=0`. The build stays safe with biased reference counting, the mimalloc allocator and per-object locks on built-in containers. See [[Thread Safety]].

| | GIL build | Free-threaded build |
|---|---|---|
| Bytecode | One thread at a time, per interpreter | Pure-Python threads run in parallel |
| One built-in operation | Atomic in practice | Protected by per-object locks |
| `x += 1` | Racy, often lucky | Racy, fails more often |

> [!important]
> The GIL makes one bytecode or one C built-in call safe. It never makes `x += 1` or any multi-step update atomic. Use a lock.

## Sources

- [threading](https://docs.python.org/3/library/threading.html)
- [3.14 multiprocessing](https://docs.python.org/3.14/whatsnew/3.14.html#multiprocessing)
- [PEP 703](https://peps.python.org/pep-0703/)
- [PEP 779](https://peps.python.org/pep-0779/)
- [free-threading HOWTO](https://docs.python.org/3/howto/free-threading-python.html)
- [What's New in 3.14](https://docs.python.org/3.14/whatsnew/3.14.html)
- [What's New in 3.15](https://docs.python.org/3.15/whatsnew/3.15.html)
- [deque](https://docs.python.org/3/library/collections.html#collections.deque)
