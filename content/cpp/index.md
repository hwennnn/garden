---
title: C++
tags: [cpp, hub]
date: 2026-10-26
aliases: ["C++"]
description: "How a C++ object's lifetime relates to its storage, how RAII binds a resource to that lifetime, and how threads share data."
---

C++ ties resources such as memory, files and locks to objects. An object lives for a stretch of time inside the memory set aside for it. RAII grabs the resource in the constructor and gives it back in the destructor, so cleanup happens when the object dies. Threads are a second concern: `std::thread` starts work immediately, and a `std::mutex` is how those threads take turns on shared data.

```mermaid
flowchart LR
  Storage[storage] --> Lifetime[lifetime]
  Lifetime --> Destructor[destructor]
  Thread[thread] --> Mutex[mutex]
  Mutex --> Guard[lock guard]
```

## Lifetime

When an object is born, when it dies, and how a reference can outlive the thing it points to.

- [[Object Lifetime]]

## Resources

Tie a resource to an object so cleanup happens automatically, plus the standard types that do this for memory and locks.

- [[Memory and RAII]]

Moving a resource is cheaper than copying it, and the rules for when C++ moves depend on the category of the expression.

- [[value-categories|Value Categories]]: lvalues, prvalues, and xvalues
- [[move-semantics|Move Semantics]]: move constructors, `noexcept`, and perfect forwarding
- [[vector-internals|Vector Internals]]: capacity, growth, and iterator invalidation

## Threads

`std::thread`, `std::mutex`, and why unlocking belongs in a destructor.

- [[C++ Concurrency]]

## How the pieces fit

Storage comes first. Lifetime begins only after initialization finishes, and it ends when destruction starts or the storage goes away. A constructor that acquires a mutex, a file, or a heap object can throw. Fully constructed subobjects are then destroyed in reverse order of initialization, which is why the release belongs in the destructor rather than on a path the function might skip.

A thread of execution is not an ordinary local resource in the same way. Destroying a `std::thread` that is still joinable is not allowed; someone has to `join` or `detach` first. The data that thread shares still needs a mutex, and the mutex still wants a guard whose destructor unlocks. [[Memory and RAII]] is that guard. [[Object Lifetime]] is why the guard's destructor runs on the way out, including when an exception leaves the function.

Read lifetime, then RAII, then concurrency. Move semantics and vector internals build on the RAII page.
