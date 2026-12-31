---
title: Memory and RAII
tags: [cpp]
date: 2026-10-26
description: "RAII binds a resource's lifetime to an object: the constructor acquires it, and the destructor releases it."
---

RAII (Resource Acquisition Is Initialization) ties a resource to an object: the object grabs the resource when it is built and gives it back when it is destroyed. A resource here is anything you must acquire before use and have only so much of: heap memory, a thread, a socket, a file, a locked mutex, disk space, a database connection.

The usual case is a local object. When its block ends, its destructor runs and the resource is freed, whether the block ended normally, by `return`, or by an exception.

```mermaid
flowchart LR
  Ctor[constructor acquires] --> Use[use]
  Use --> Dtor[destructor releases]
```

## The rule

Wrap the resource in a class:

- The constructor acquires it, or throws if it can't. So if the object exists, the resource is there, and code using it doesn't need to check.
- The destructor releases it and never throws.
- You only use the resource through a local or temporary object, or through something owned by one.

Resources are released in reverse order of acquisition when their owning objects die. If a constructor throws halfway, the members and bases that were already built are destroyed in reverse order, so nothing leaks. This all rests on [[Object Lifetime]] and stack unwinding. Since C++11, move semantics let you hand a resource to another object, a container, or another thread, and the release still happens exactly once.

A class with `open()` and `close()`, `lock()` and `unlock()`, or `init()` and `destroy()` is the usual shape of a type that is not RAII. The caller has to hit the release call on every path.

```cpp
std::mutex m;

void bad() {
    m.lock();
    f();                  // if f() throws, the mutex stays locked
    if (!everything_ok())
        return;           // early return, still locked
    m.unlock();
}

void good() {
    std::lock_guard<std::mutex> lk(m); // acquisition is initialization
    f();                               // throw or return, the mutex is released
}
```

## What the library already does

`std::string`, `std::vector`, and `std::jthread` (since C++20) acquire in constructors that throw on failure and release in destructors that do not throw. They do not need an explicit cleanup call.

Since C++11 the library also wraps resources you allocate yourself. `std::unique_ptr` and `std::shared_ptr` manage dynamic memory. Build a `shared_ptr` with `std::make_shared` (also C++11), and a `unique_ptr` with `std::make_unique` (added in C++14). `std::lock_guard`, `std::unique_lock`, and `std::shared_lock` manage mutexes. [[C++ Concurrency]] is why the mutex case matters: destroying a mutex that a thread still owns is undefined, so the unlock has to happen on the way out.

`std::unique_ptr` owns one object and deletes it when the `unique_ptr` is destroyed, reset, or given a new pointer. By default it calls `delete`; there is also an array form for memory from `new[]`. It can be empty and own nothing.

You can move a `unique_ptr` but not copy it, so two of them never both think they own the same pointer. A `const unique_ptr` can't give its ownership away.

RAII doesn't cover things you never acquire up front: CPU time, free cores, cache space, network bandwidth, power, stack memory. A constructor can't reserve those for the object's whole life.

## Sources

- [RAII](https://en.cppreference.com/w/cpp/language/raii.html)
- [std::unique_ptr](https://en.cppreference.com/w/cpp/memory/unique_ptr.html)
- [Object lifetime](https://en.cppreference.com/w/cpp/language/lifetime.html)
