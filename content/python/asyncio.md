---
title: Asyncio
tags: [python, internals]
date: 2026-10-26
aliases: [asyncio]
description: Asyncio runs tasks on one event loop, and its locks do not cover state touched from other OS threads.
---

Asyncio runs many tasks on one thread by switching between them at each `await`, all driven by one [[Event Loop|event loop]]. It is great for waiting on lots of network calls at once.

## Starting and waiting for tasks

- **`create_task`** schedules a coroutine right away. Keep a reference to the returned task and await it, or nobody sees it if it fails.
- **`gather`** waits for several awaitables and returns results in input order. By default it surfaces the first exception and leaves the other tasks running. Passing `return_exceptions=True` stores errors in the result list instead, so you must inspect every item.
- **`TaskGroup` (3.11+)** cancels the remaining children when one fails, waits for their cleanup, and raises an `ExceptionGroup`.

## Primitives and the rule they enforce

First decide what you want to limit, then pick the tool.

| Object | What it actually bounds |
|---|---|
| `Queue(maxsize=N)` | `put` waits while N items sit buffered. That is backpressure. Every successful `get` needs one `task_done`, including a stop sentinel ([[Bounded Worker Pool]]). |
| `Lock` | One task in a critical section. Do not hold it across slow I/O. |
| `Semaphore(N)` | At most N holders. It bounds active use, not queued backlog. |
| `asyncio.timeout` (3.11+) | Cancels the current task at the deadline and surfaces `TimeoutError`. Cleanup must re-raise cancellation. |

A semaphore is not a queue bound. If you wrap work in `Semaphore(2)` but still create one task per input with `gather`, only two run at a time, yet a million inputs still means a million task objects in memory. For a huge stream, use a bounded `Queue` and a fixed set of workers.

On cancellation, clean up in `finally` and re-raise `CancelledError`. Swallowing it breaks the caller's shutdown. Cancelling an await of `to_thread` does not forcibly stop the function already running in that thread.

## Thread safety

Asyncio primitives are not thread-safe, and asyncio locks do not protect state touched from other OS threads. Use a `threading` lock for shared cross-thread state, and do not block the event loop ([[Thread Safety]]).

To hand work to the event loop from another thread, use `loop.call_soon_threadsafe` or `asyncio.run_coroutine_threadsafe`.

## Gotchas

### Coroutine left unscheduled

**Symptom:** The function does nothing, or a task's exception vanishes.

**Cause:** Calling an `async def` only builds a coroutine, and an unowned `create_task` can finish with nobody awaiting it.

**Fix:** `await` it, or keep the task inside a `TaskGroup`.

## Sources

- [asyncio tasks](https://docs.python.org/3/library/asyncio-task.html)
- [queues](https://docs.python.org/3/library/asyncio-queue.html)
- [synchronization](https://docs.python.org/3/library/asyncio-sync.html)
