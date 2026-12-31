---
title: Bounded Worker Pool
tags: [python, internals]
date: 2026-10-26
aliases: [worker pool]
description: An async worker pool that limits how many items wait and, separately, how many of them run.
---

A bounded worker pool runs async jobs with two separate limits: how many items may wait in a buffer, and how many may run at once. Setting one does not set the other.

Think of a restaurant with a small waiting bench and a fixed number of tables. The bench is the queue. The tables are the workers.

```mermaid
flowchart TD
  p["producer"] -->|"await put (blocks when full)"| q["Queue(maxsize)"]
  q --> w1["worker 1"]
  q --> w2["worker 2"]
  q --> w3["worker N"]
  w1 --> r["results[i]"]
  w2 --> r
  w3 --> r
```

## The two bounds

- **Queue size** limits buffered items. The producer `await`s `queue.put`, so it cannot run ahead of the buffer.
- **Worker count** limits active calls. A fixed set of long-lived workers pulls from the queue. The pool never creates one task per input.

Results go into a slot by input index, so the output order matches the input even when jobs finish out of order.

Why not wrap `gather` with a [[Asyncio|semaphore]]? That limits how many jobs run, but it still creates a task for every item up front. For a huge input stream, memory grows with the input size.

## A minimal version

Each worker pulls `(index, item)` pairs until it sees `None`. It applies an optional per-item deadline and stores either the result or the exception at the item's index.

```python
async def bounded_map(fn, items, limit, timeout=None):
    queue, results = asyncio.Queue(maxsize=limit), [None] * len(items)
    async def worker():
        while (job := await queue.get()) is not None:
            i, x = job
            try:
                async with asyncio.timeout(timeout):  # None means no limit
                    results[i] = await fn(x)
            except Exception as error:  # includes TimeoutError
                results[i] = error
    workers = [asyncio.create_task(worker()) for _ in range(limit)]
    try:
        for job in [*enumerate(items), *[None] * limit]:
            await queue.put(job)
        await asyncio.gather(*workers)
    finally:
        for w in workers:
            w.cancel()
    return results
```

A small trace: two workers, a 0.1 s deadline, and a job that squares its input but sleeps 0.3 s on odd numbers.

| Input | Result |
|---|---|
| 1 | `TimeoutError()` |
| 2 | `4` |
| 3 | `TimeoutError()` |
| 4 | `16` |
| 5 | `TimeoutError()` |

The even items finish first, but the list still follows input order. `asyncio.timeout` needs Python 3.11 or later. Here both limits use the same number for brevity; a real pool can take them as separate arguments.

## Gotchas

### Memory grows while only N jobs run

**Symptom:** Only N workers are busy, but memory keeps climbing.

**Cause:** Every input became a task, or the queue has no `maxsize`, so the producer enqueued everything at once.

**Fix:** Use a fixed set of workers and `Queue(maxsize=...)` so `put` waits.

### `task_done` called too often

**Symptom:** `ValueError: task_done() called too many times`, or `queue.join()` never returns.

**Cause:** `task_done` sat in a `finally` that also wrapped `await queue.get()`. A worker cancelled while waiting in `get` still called it. Or a `get` path skipped it.

**Fix:** Call `task_done` exactly once per successful `get`, including stop sentinels. Or skip `join` entirely, as above, and treat the workers finishing as the completion signal.

### Workers outlive the caller

**Symptom:** After the caller is cancelled, worker tasks keep running.

**Cause:** Nothing cancels the workers when the producer loop exits early.

**Fix:** Cancel them in a `finally`, as above. Test that no extra tasks remain after a cancel.

> [!important]
> `except Exception` does not catch `asyncio.CancelledError`, which derives from `BaseException` since Python 3.8. So cancelling the caller still stops the pool. Do not add a bare `except` that swallows it.

## Sources

- [asyncio queues](https://docs.python.org/3/library/asyncio-queue.html)
- [asyncio.timeout](https://docs.python.org/3/library/asyncio-task.html#asyncio.timeout)
- [asyncio.CancelledError](https://docs.python.org/3/library/asyncio-exceptions.html#asyncio.CancelledError)
