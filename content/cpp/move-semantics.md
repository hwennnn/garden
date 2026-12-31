---
title: Move Semantics
description: Moving transfers ownership of resources instead of copying them, and forwarding references preserve whether the caller passed an lvalue or an rvalue.
tags: [cpp]
date: 2026-10-26
---

**Move semantics** lets an object hand its resources (a heap pointer, a file handle, a size) to another object instead of duplicating them. A move constructor takes an rvalue reference `T&&`, steals the pointer, and leaves the source in a valid but unspecified state that is still safe to destroy. Which overload runs depends on the [[value-categories|value category]] of the argument.

```mermaid
flowchart LR
  A["caller passes lvalue s"] -->|copy| C["Buffer(const Buffer&)"]
  B["caller passes std::move(s)"] -->|move| M["Buffer(Buffer&&) noexcept"]
```

## Why noexcept matters

When a `std::vector` grows, it relocates its elements. If moving an element might throw, the vector cannot offer its strong exception guarantee by moving, so it copies instead. Marking the move constructor `noexcept` lets growth move.

```cpp
std::vector<Widget> v;
v.reserve(1024);  // if Widget move is noexcept, growth can move

static_assert(std::is_nothrow_move_constructible_v<Widget>);
```

Mark move construction and move assignment `noexcept` when they only steal pointers, handles, and sizes.

## Returning by value

Returning by value is usually cheap. Often the returned object is constructed directly in the caller's storage, and since C++17 several prvalue cases have guaranteed copy elision. A named local is an NRVO (named return value optimization) candidate; if the compiler does not elide, it moves.

```cpp
std::vector<int> make_data() {
  std::vector<int> v;
  v.reserve(1000);
  return v;       // NRVO candidate; otherwise move is cheap
}
```

A good default: take cheap scalars by value, read-only large objects by `const&`, take ownership by value when you will store a copy anyway, and use forwarding references only in generic wrappers or factories.

## Forwarding references

A **forwarding reference** (sometimes called a universal reference) is `T&&` where `T` is deduced, in the exact form `T&&` or `auto&&`. It binds to both lvalues and rvalues because of **reference collapsing**: whenever an lvalue reference is involved, the result is an lvalue reference (`T& &`, `T& &&`, `T&& &` all become `T&`), and only `T&& &&` stays `T&&`.

```cpp
template <class T>
void wrapper(T&& x) { target(std::forward<T>(x)); }

std::string s = "alpha";
wrapper(s);             // T = std::string&, parameter collapses to std::string&
wrapper(std::move(s));  // T = std::string, parameter is std::string&&
```

`void Box<T>::set(T&& value)` is not forwarding, because `T` is fixed by the class. `std::vector<T>&&` is not forwarding either, because the pattern is not exactly `T&&`.

| Tool | Effect | Use it when |
|---|---|---|
| `std::move(x)` | Unconditionally casts to an rvalue | You are done with `x` and want to give it away |
| `std::forward<T>(x)` | Casts to rvalue only if the caller passed one | Passing through a forwarding reference |

> [!important]
> Inside a forwarding wrapper, `std::move(args)...` turns every argument into an rvalue, even ones the caller passed as lvalues. Use `std::forward<Args>(args)...`, as `emplace_back` does.

Related: [[memory-and-raii|Memory and RAII]], [[vector-internals|Vector Internals]].

## Sources

- [Move constructors](https://en.cppreference.com/w/cpp/language/move_constructor.html)
- [Copy elision](https://en.cppreference.com/w/cpp/language/copy_elision.html)
- [std::forward](https://en.cppreference.com/w/cpp/utility/forward.html)
