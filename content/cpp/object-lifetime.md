---
title: Object Lifetime
tags: [cpp]
date: 2026-10-26
description: "An object's lifetime starts when storage exists and initialization finishes, and ends when destruction starts or that storage goes away."
---

An object's **lifetime** is the stretch of time when the object exists and you may use it. It always fits inside the life of the memory (storage) it sits in. Memory can exist before the object is built and after it is destroyed, but an object can never outlive its memory.

```mermaid
flowchart LR
  Storage[storage allocated] --> Init[initialization finishes]
  Init --> Live[object is alive]
  Live --> End[destructor starts, storage freed or reused]
```

## When does it begin?

Lifetime begins once two things are true:

- Storage of the right size and alignment exists.
- Initialization has finished. If the type has no constructor, or a trivial one, that happens right away.

A few special cases follow the same idea. A union member comes alive only when it becomes the active member. Some operations, like `std::allocator::allocate` or `std::malloc`, can create simple "implicit-lifetime" objects (such as plain structs of `int`s) directly in raw storage.

## When does it end?

| What happens | Lifetime ends |
|---|---|
| The destructor of a class object is called | when the destructor starts |
| A non-class object (an `int`, a pointer) is destroyed | at destruction |
| Its storage is freed | when the memory is released |
| Another object reuses the storage | at reuse |

Members and base classes come alive in initialization order and die in reverse. That is what lets [[Memory and RAII]] clean up when a constructor throws halfway: every member already built gets destroyed, newest first.

## Dangling references

A reference has its own lifetime, separate from the object it names. If the object dies first, the reference **dangles**. It still exists, but using it is undefined behavior.

```cpp
const std::string& first(const std::vector<std::string>& v) { return v[0]; }

const std::string& ok  = std::string("hello");  // temporary lives as long as ok
const std::string& bad = first({"a", "b"});     // vector dies at end of this line
// reading bad here is undefined behavior
```

Binding a temporary directly to a `const&` stretches the temporary's life to match the reference. That rule does not pass through a function call. In `first({"a", "b"})`, the temporary vector dies at the end of the full expression, so `bad` points at freed memory.

> [!important]
> Lifetime is what [[Memory and RAII]] uses to hold a resource for exactly as long as an object exists. It also matters in [[C++ Concurrency]]: if one thread destroys an object while another still uses it, no mutex can save you.

## Sources

- [Object lifetime](https://en.cppreference.com/w/cpp/language/lifetime.html)
- [Reference initialization: lifetime of a temporary](https://en.cppreference.com/w/cpp/language/reference_initialization.html)
