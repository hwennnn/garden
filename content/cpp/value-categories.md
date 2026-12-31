---
title: Value Categories
description: Every C++ expression is an lvalue, prvalue, or xvalue, and that category decides which references it can bind to.
tags: [cpp]
date: 2026-10-26
---

Every C++ expression has a **value category**, and it decides which references the expression can bind to. Categories classify expressions, not objects. The same object can be named by an lvalue expression on one line and an xvalue expression on the next. Rough rule: an lvalue is something you can come back to by name, like `s`; an rvalue is a temporary, or something you explicitly say may be consumed, like `std::move(s)`.

| Category | Meaning | Examples | Binds to |
|---|---|---|---|
| lvalue | Identifies a persistent object or function | `x`, `*p`, `arr[i]`, `obj.member` | `T&`, `const T&` |
| prvalue | Pure rvalue; computes a value, often a temporary | `42`, `make_string()`, `Widget{}` | `T&&`, `const T&` |
| xvalue | Expiring value; has identity but resources may be reused | `std::move(x)` | `T&&`, `const T&` |
| glvalue | Has identity | lvalue or xvalue | depends |
| rvalue | Temporary-like | prvalue or xvalue | usually `T&&` or `const T&` |

One rule explains most of the confusion: **a named rvalue reference is an lvalue**. Inside a function, every named parameter is an lvalue expression, so you must cast again to move from it.

```cpp
void sink(std::string&& r) {
  use(r);             // r has a name, so expression r is an lvalue
  use(std::move(r));  // cast again if you really want to move from it
}
```

This is why generic wrappers need `std::forward`. See [[move-semantics|Move Semantics]] and [[object-lifetime|Object Lifetime]].

## Sources

- [Value categories](https://en.cppreference.com/w/cpp/language/value_category.html)
