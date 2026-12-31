---
title: Vector Internals
description: How std::vector tracks size and capacity, why push_back is amortized O(1), and which operations invalidate iterators.
tags: [cpp]
date: 2026-10-26
---

`std::vector` is one contiguous dynamic array. Contiguous memory is cache-friendly and gives random access, which is why it is the default sequence container. Under the hood it tracks two things: how many elements are built (size) and how much room is allocated (capacity). A typical implementation holds three pointers. The standard only fixes behavior, cost and invalidation rules, not this exact layout.

```cpp
template <class T, class Allocator = std::allocator<T>>
class vector_like {
  T* begin_;      // first constructed element
  T* end_;        // one past last constructed element
  T* cap_;        // one past allocated storage
  Allocator alloc_;
};
```

On `push_back`, if there is spare room (`end_ != cap_`), the new element is built at `end_`. If the vector is full, the vector allocates a larger block, moves or copies the existing elements across (moving only if that is [[move-semantics|noexcept]]), constructs the new element, destroys and frees the old storage, and only then updates its pointers.

Growth is geometric: each time the vector is full, capacity grows by a fixed factor, such as 1.5x or 2x depending on the library. One growth moves or copies all n elements, so it costs O(n). But growths get rarer as the vector gets bigger, so each element moves only a few times on average. That makes `push_back` amortized O(1).

Here is `size/capacity` after each of 10 `push_back` calls with libc++, which doubles:

```text
1/1 2/2 3/4 4/4 5/8 6/8 7/8 8/8 9/16 10/16
```

Three calls are easy to mix up:

- `reserve(n)` allocates room for n elements up front, so later appends don't reallocate.
- `resize(n)` changes how many elements exist, building or destroying them.
- `capacity()` counts allocated slots, not live elements.

## Which operations break iterators?

An iterator, pointer or reference into a vector stops being valid when the element it points at moves or dies.

| Operation | Invalidation | Reason |
|---|---|---|
| `push_back` without reallocation | Past-the-end iterator only | Constructs one new element |
| `push_back` with reallocation | All iterators, pointers, references | Elements move to a new block |
| Middle insert or erase | At or after the position | Elements shift to stay contiguous |
| `clear` | All iterators, pointers, references | Every element is destroyed; capacity is unchanged |
| `shrink_to_fit` | All, if it reallocates | Non-binding request |

> [!important]
> Never keep a pointer or iterator into a vector across a `push_back` unless you called `reserve` first. A reallocation moves every element and leaves the old pointer dangling.

Related: [[memory-and-raii|Memory and RAII]], [[object-lifetime|Object Lifetime]].

## Sources

- [std::vector](https://en.cppreference.com/w/cpp/container/vector.html)
- [std::vector::clear](https://en.cppreference.com/w/cpp/container/vector/clear.html)
