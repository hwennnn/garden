---
title: C++ Concurrency
tags: [cpp]
date: 2026-10-26
aliases: ["C++ Concurrency"]
description: "std::thread starts work at construction, and std::mutex plus a lock guard keep shared data exclusive."
---

`std::thread` (C++11, in `<thread>`) runs a function on its own thread, so two pieces of work can run at the same time. When threads share data, you need a way to stop them changing it at once. The basic tool is `std::mutex` (in `<mutex>`), which lets one thread in at a time.

```mermaid
flowchart LR
  Main[main thread] --> T[std::thread runs f]
  T --> M[lock std::mutex]
  M --> S[change shared data]
  S --> J[main calls join]
```

## A small example

Two threads each add 100,000 to a shared counter. The `lock_guard` locks the mutex when it is created and unlocks it when it goes out of scope.

```cpp
int counter = 0;
std::mutex m;

void add_many() {
  for (int i = 0; i < 100000; ++i) {
    std::lock_guard<std::mutex> lock(m);
    ++counter;
  }
}

int main() {
  std::thread a(add_many);
  std::thread b(add_many);
  a.join();
  b.join();
  std::cout << counter << '\n';  // 200000
}
```

Remove the lock and the result changes from run to run (one try printed 176135, another 195433). Two threads read the same old value, both add one, and one update is lost. That is a data race, and in C++ it is undefined behavior.

## Starting and finishing a thread

- The thread starts as soon as the `std::thread` is constructed.
- The function's return value is ignored. To get a result back, use `std::promise`/`std::future`, or write to data guarded by a mutex or `std::atomic`.
- If the function throws and doesn't catch, the program calls `std::terminate`.
- `std::thread` can be moved but not copied, so only one object owns a running thread.

Before a `std::thread` object is destroyed, you must call `join` (wait for it to finish) or `detach` (let it run on its own). Destroying a thread that is still joinable calls `std::terminate`. It does not stop the thread. Since C++20, `std::jthread` joins itself in its destructor and supports cancellation.

## Why use a lock guard?

Calling `m.lock()` and `m.unlock()` by hand is easy to get wrong. An early `return` or an exception skips the `unlock`, and every other thread waits forever.

A guard follows [[Memory and RAII]]: it locks in its constructor and unlocks in its destructor. So the mutex is held for exactly the [[Object Lifetime]] of the guard. Use `std::lock_guard` for a simple scope, and `std::unique_lock` when you need to unlock early or use a condition variable.

Some rules for `std::mutex` itself:

- It is not recursive. Locking it again from the thread that already holds it is undefined behavior.
- It can't be copied or moved.
- Destroying it, or ending a thread, while it is still locked is undefined behavior.

> [!important]
> A mutex protects access, not lifetime. If one thread destroys an object while another still uses it, locking won't help. That is a lifetime bug.

## Sources

- [std::thread](https://en.cppreference.com/w/cpp/thread/thread.html)
- [std::mutex](https://en.cppreference.com/w/cpp/thread/mutex.html)
- [RAII](https://en.cppreference.com/w/cpp/language/raii.html)
