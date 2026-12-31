---
title: Coroutines
tags: [os-networking]
date: 2026-10-26
aliases: [coroutine]
description: "A coroutine is a function that can pause and resume later, letting one thread juggle many waiting tasks."
---

A coroutine is a function that can pause in the middle and pick up later where it left off. While it is paused, the same thread runs other coroutines.

This is called cooperative multitasking: each task decides when to give up control, usually at an `await`. Nothing forces it off the CPU, unlike a thread that the OS can preempt at any moment.

## How it works

Pausing means saving the function's place: its local variables and the point to resume from. There are two common ways to do that.

- **Stackless**: the compiler rewrites the function into a small state machine whose locals live in a heap object. Python `async def`, JavaScript `async` functions, Rust `async` and C++20 coroutines work this way. You can only pause at an explicit `await`.
- **Stackful**: each coroutine gets its own small stack, so it can pause from deep inside nested calls. Lua coroutines and Go goroutines work this way.

An **event loop** decides which paused coroutine runs next, usually the one whose I/O just finished. Python asyncio and JavaScript run their loop on one thread. Go's runtime is different: it spreads goroutines across a few OS threads (M:N scheduling) and, since Go 1.14, can preempt a goroutine that never yields.

```mermaid
sequenceDiagram
  participant L as Event loop
  participant A as fetch("a")
  participant B as fetch("b")
  L->>A: run until await
  A-->>L: waiting on I/O
  L->>B: run until await
  B-->>L: waiting on I/O
  L->>A: I/O done, resume
  L->>B: I/O done, resume
```

## A small example

Three tasks that each wait one second finish in about one second total, because they wait at the same time on one thread:

```python
import asyncio, time

async def fetch(name, delay):
    await asyncio.sleep(delay)  # suspend here; the loop runs others
    return name

async def main():
    start = time.perf_counter()
    results = await asyncio.gather(fetch("a", 1), fetch("b", 1), fetch("c", 1))
    print(results, round(time.perf_counter() - start, 1))

asyncio.run(main())
# ['a', 'b', 'c'] 1.0
```

## Thread vs coroutine

| | Thread | Coroutine |
|---|---|---|
| Who switches | the OS kernel | the program or runtime |
| Switch cost | higher (kernel entry) | lower (a function return and call) |
| Memory | a stack of megabytes reserved | a few kilobytes or less |
| Runs on many cores | yes | only if the runtime spreads them (Go does, asyncio doesn't) |
| A blocking call | blocks that one thread | blocks every coroutine on the loop |

Coroutines fit lots of tasks that mostly wait: network calls, sockets, timers. Threads or processes fit CPU-heavy work and libraries that make blocking calls.

> [!important]
> One blocking call inside a coroutine, like `time.sleep(5)` or a synchronous database driver, freezes the whole event loop. Use the `await` version or move the call to a thread.

For Python's loop see [[Event Loop]] and [[Asyncio]]. The [[Global Interpreter Lock (GIL)|GIL]] is why CPU-bound Python threads don't run in parallel. Goroutines and channels are covered in [[Go Concurrency]].

## Sources

- [Python docs: Coroutines and tasks](https://docs.python.org/3/library/asyncio-task.html)
- [cppreference: Coroutines (C++20)](https://en.cppreference.com/w/cpp/language/coroutines)
- [Go 1.14 release notes (asynchronous preemption)](https://go.dev/doc/go1.14#runtime)
- [Lua 5.4 manual: Coroutines](https://www.lua.org/manual/5.4/manual.html#2.6)
