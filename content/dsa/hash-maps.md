---
title: Hash Maps
tags: [dsa]
date: 2026-10-26
aliases: [hash map]
description: "A hash map turns a key into a table slot with a hash function, giving O(1) average lookups. Java, C#, Python and C++ lay out that table in different ways."
---

A **hash map** stores key-value pairs in a table and uses a hash function to turn each key into a slot number. Lookups, inserts and deletes are O(1) on average. When two keys land in the same slot (a collision), the map either chains them in a list or probes for another free slot.

## What makes a good hash?

- **Deterministic**: the same key always gives the same hash.
- **Even spread**: keys scatter across all slots, so chains stay short.
- **Small change, big difference**: flipping one bit of the key changes about half the bits of the hash.
- **Seeded for untrusted keys**: an attacker who knows the hash function can send many colliding keys and make every lookup O(n). Python adds a random seed to `str` and `bytes` hashes for this reason, controlled by `PYTHONHASHSEED`.

Keys must not change while they sit in the map. If a key's hash changes, the map looks in the wrong slot and can't find it.

## How four languages build it

```mermaid
flowchart LR
  K[key] --> H[hash function] --> S[slot index]
  S --> C[chaining: a list per slot]
  S --> O[open addressing: probe the next slot]
```

| Map | Collision handling | Notable details |
|---|---|---|
| Java `HashMap` | Chaining | Table size is a power of two. The hash mixes in its high bits (`h ^ (h >>> 16)`) before masking. A chain turns into a red-black tree at 8 entries once the table has 64 slots, and back into a list at 6. Grows at 0.75 load. Not thread-safe; use `ConcurrentHashMap`. |
| C# `Dictionary` | Chaining through an array | Buckets hold indexes into one entries array, so chains are not separate heap nodes. Table sizes are prime. |
| Python `dict` | Open addressing | Probes with a "perturb" sequence that mixes in the high bits. A small index table points into a dense entries array, which is why dicts keep insertion order. Grows when 2/3 full. More on [[Python Containers]]. |
| C++ `unordered_map` | Chaining with nodes | The standard promises that references to elements stay valid across a rehash, which in practice forces separate nodes. |

## Gotchas

### C# structs as keys are slow

**Symptom:** a `Dictionary` keyed by a struct is far slower than expected.
**Cause:** the default `ValueType.GetHashCode` can fall back to reflection, and in some cases hashes only the first field, so many keys collide.
**Fix:** override `Equals` and `GetHashCode` on the struct, for example with `HashCode.Combine`.

> [!important]
> Equal keys must have equal hashes. In Java, overriding `equals` without `hashCode` breaks every hash-based collection.

## Sources

- [OpenJDK HashMap source](https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/util/HashMap.java)
- [.NET Dictionary source](https://github.com/dotnet/runtime/blob/main/src/libraries/System.Private.CoreLib/src/System/Collections/Generic/Dictionary.cs)
- [CPython dictobject.c](https://github.com/python/cpython/blob/main/Objects/dictobject.c)
- [Python command line and environment (PYTHONHASHSEED)](https://docs.python.org/3/using/cmdline.html)
- [Performance implications of default struct equality in C#](https://devblogs.microsoft.com/premier-developer/performance-implications-of-default-struct-equality-in-c/)
