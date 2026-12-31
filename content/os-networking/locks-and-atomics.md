---
title: Locks and Atomics
tags: [os-networking]
date: 2026-10-26
aliases: [mutex, false sharing, Coffman conditions]
description: "How threads share data safely: races, mutexes and spinlocks, deadlocks, atomic operations, memory order and false sharing."
---

When two threads touch the same data and at least one writes, you need a lock or an atomic operation. Without one, the result depends on timing, and the bug may only show up once in a million runs.

## What a race looks like

`count++` looks like one step, but the CPU does three: load the value, add one, store it back. Two threads can both load 5, both add one, and both store 6. One increment is lost.

```c
long plain = 0; atomic_long safe = 0;
void *work(void *_) {
    for (int i = 0; i < 1000000; i++) { plain++; atomic_fetch_add(&safe, 1); }
    return NULL;
}
// 4 threads -> plain=1447450 atomic=4000000 (plain changes every run)
```

The code that must run without interruption is the **critical section**. In C and C++, unsynchronized access with at least one write is a **data race**, which is undefined behavior, not just a wrong number.

## Mutex vs spinlock

A **mutex** lets one thread in at a time. A thread that finds it taken goes to sleep. On Linux the uncontended case never enters the kernel: it is one atomic instruction on a futex word, and only waiting threads make a system call.

A **spinlock** never sleeps. It loops, checking the lock until it frees up.

| | Mutex | Spinlock |
|---|---|---|
| When the lock is taken | sleeps | burns a CPU core while waiting |
| Good for | most critical sections | a few instructions, on multiple cores, where the holder can't be descheduled |

Other common tools:

- A **semaphore** lets up to N threads in, which is handy for limiting connections.
- A **reader-writer lock** lets many readers in at once, or one writer. A steady stream of readers can starve writers.
- A **condition variable** lets a thread sleep until some condition holds. Always re-check the condition in a `while` loop, because wakeups can be spurious.

## Deadlock and friends

A deadlock needs all four Coffman conditions: mutual exclusion, hold and wait, no preemption, and circular wait. Break any one and deadlock can't happen.

The usual fix breaks circular wait: always take locks in the same global order. Other options are taking every lock at once, using try-lock with a backoff, and holding locks briefly.

```mermaid
flowchart LR
  T1[Thread 1<br/>holds A] -- waits for --> B[Lock B]
  T2[Thread 2<br/>holds B] -- waits for --> A[Lock A]
```

- **Livelock**: threads keep reacting to each other and make no progress. Random backoff helps.
- **Starvation**: one thread never gets its turn. Fair locks help.
- **Priority inversion**: a low-priority thread holds a lock a high-priority thread needs. Priority inheritance temporarily boosts the holder.

Database row locks follow the same ideas at a different layer; see [[Locking]].

## Atomics

An atomic operation happens all at once from every other thread's point of view. The building block is **compare-and-swap** (CAS): "if the value is still A, set it to B". On x86 it is a single `lock cmpxchg` instruction.

CAS can be fooled by **ABA**: the value changes from A to B and back to A, and CAS thinks nothing happened. Adding a version counter next to the value fixes it.

- **Lock-free**: some thread always makes progress, even if others stall.
- **Wait-free**: every thread finishes in a bounded number of steps.

Lock-free is not automatically faster. With little contention, a plain mutex is often just as quick and much easier to get right.

## Memory order

CPUs and compilers reorder memory operations for speed. Memory order says how much reordering you allow around an atomic. From weakest to strongest: `relaxed`, `acquire`/`release`, and `seq_cst`.

The common pattern is publish and consume. The writer fills in data, then does a **release** store to a flag. A reader that sees the flag with an **acquire** load is guaranteed to see the data too. x86 already keeps most operations in order; ARM reorders more, so missing barriers show up there first. In C and C++, `volatile` is not a substitute for atomics.

## False sharing

CPU caches move memory in 64-byte lines on most x86 chips. If two threads write two different variables on the same line, the line bounces between cores and both slow down. Fix it by padding or aligning each hot variable to its own line, or by giving each thread its own copy and combining at the end.

> [!important]
> Python's GIL does not make `count += 1` safe across threads either. See [[Thread Safety]].

## Sources

- [futex(7)](https://man7.org/linux/man-pages/man7/futex.7.html)
- [cppreference: std::memory_order](https://en.cppreference.com/w/cpp/atomic/memory_order)
- [cppreference: Multi-threaded executions and data races](https://en.cppreference.com/w/cpp/language/multithread)
- [Wikipedia: Deadlock (computer science)](https://en.wikipedia.org/wiki/Deadlock_(computer_science))
- [Wikipedia: ABA problem](https://en.wikipedia.org/wiki/ABA_problem)
