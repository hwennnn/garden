---
title: Event Loop
tags: [python, internals]
date: 2026-10-26
aliases: [event loop]
description: One thread that runs ready async work, notices timers and I/O, and resumes what suspended.
---

An event loop is the scheduler inside `asyncio`. It runs one task at a time on one thread, and switches tasks only when the running one waits on `await`. That is why it handles thousands of idle sockets with no threads.

## Coroutine, task, future

- A **coroutine** is what you get when you call an `async def` function. Nothing has run yet.
- A **task** wraps a coroutine and schedules it on the loop. It holds the result, the exception, or the cancellation.
- A **future** is a placeholder for one result that arrives later. A task is a future that runs a coroutine.

```mermaid
flowchart LR
  ready["ready queue"] --> run["run one task"]
  run -->|"await something not done"| wait["parked: timer or I/O"]
  wait -->|"timer fires or socket ready"| ready
  run -->|"returns"| done["task done"]
```

## When does `await` switch?

Only when the thing you await is not finished yet. If it is already done, the current task keeps going and no other task runs.

Here two tasks sleep for different times. B wakes first because its timer is shorter:

```python
import asyncio

async def step(name, delay):
    print("start", name)
    await asyncio.sleep(delay)
    print("resume", name)
    return name

async def main():
    print(await asyncio.gather(step("A", 0.02), step("B", 0.01)))

asyncio.run(main())
# start A, start B, resume B, resume A, ['A', 'B']
```

`gather` still returns results in the order you passed them, not the order they finished.

### Blocking the loop

**Symptom:** Timers, network replies and cancellation all freeze at once.

**Cause:** Something ran on the loop thread without awaiting: `time.sleep`, a synchronous HTTP client, or a long CPU loop.

**Fix:** Use async libraries. Send blocking I/O to a thread with `asyncio.to_thread` ([[Asyncio]]). Send CPU-heavy Python to a process ([[Multiprocessing]]).

## asyncio, threads or processes?

| Work | Use | Catch |
|---|---|---|
| Many sockets that mostly wait | asyncio | One blocking call stalls every task |
| A blocking library you can't change | threads | Shared state can race. You can't force-stop a thread |
| CPU-heavy pure Python | processes | Slow start, arguments must be pickled, no shared memory |

In a normal CPython build, the [[Global Interpreter Lock (GIL)|GIL]] lets one thread run Python bytecode at a time. Threads still help with I/O because the lock is released while they wait. `asyncio.to_thread` does not make CPU work parallel.

A semaphore limits how many tasks run at once, but not memory. If you create a task for every item first, they all sit in memory anyway. See [[Bounded Worker Pool]].

> [!important]
> One loop can wait on a huge number of tasks, but one blocking call freezes all of them, cancellation included.

## Sources

- [asyncio event loop](https://docs.python.org/3/library/asyncio-eventloop.html)
- [Coroutines and tasks](https://docs.python.org/3/library/asyncio-task.html)
