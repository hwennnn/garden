---
title: CS Fundamentals and Languages Roadmap
description: "An ordered checklist for algorithms, data structures, Python, and C++."
tags: [roadmap, dsa]
date: 2026-10-28
---

This path covers the groundwork every specialty uses: algorithms and data structures, and how Python and C++ actually run your code.

## Algorithms: fundamentals

Searching and the basic patterns.

- [ ] [[dsa/hash-maps|Hash Maps]]: constant-time lookups behind most solutions
- [ ] [[dsa/two-pointers|Two Pointers]]: linear scans over sorted data
- [ ] [[dsa/sliding-window|Sliding Window]]: subarray problems in one pass
- [ ] [[dsa/binary-search|Binary Search]]: halving a sorted range
- [ ] [[dsa/binary-search-on-answer|Binary Search on Answer]]: searching over possible answers
- [ ] [[dsa/ternary-search|Ternary Search]]: finding the peak of a unimodal function
- [ ] [[dsa/monotonic-stack|Monotonic Stack]]: next greater and smaller elements
- [ ] [[dsa/breadth-first-search|Breadth-First Search]]: shortest steps in unweighted graphs

## Algorithms: core

Graphs, DP, and math.

- [ ] [[dsa/graph-theory|Graph Theory]]: the vocabulary of graphs
- [ ] [[dsa/topological-sort|Topological Sort]]: ordering tasks with dependencies
- [ ] [[dsa/shortest-paths|Shortest Paths]]: weighted distances
- [ ] [[dsa/dijkstra|Dijkstra]]: shortest paths with non-negative weights
- [ ] [[dsa/union-find|Union Find]]: tracking connected groups
- [ ] [[dsa/kruskal|Kruskal]]: minimum spanning trees
- [ ] [[dsa/strongly-connected-components|Strongly Connected Components]]: cycles in directed graphs
- [ ] [[dsa/dynamic-programming|Dynamic Programming]]: reusing subproblem answers
- [ ] [[dsa/knapsack|Knapsack]]: the classic DP family
- [ ] [[dsa/number-theory|Number Theory]]: primes, gcd, and modular math
- [ ] [[dsa/combinatorics|Combinatorics]]: counting arrangements

## Algorithms: advanced

Specialized structures and techniques.

- [ ] [[dsa/trie|Trie]]: prefix lookups on strings
- [ ] [[dsa/xor-trie|XOR Trie]]: maximum XOR queries
- [ ] [[dsa/rabin-karp|Rabin-Karp]]: string matching with rolling hashes
- [ ] [[dsa/segment-tree|Segment Tree]]: range queries with updates
- [ ] [[dsa/binary-indexed-tree|Binary Indexed Tree]]: compact prefix sums
- [ ] [[dsa/binary-lifting|Binary Lifting]]: jumping up trees in log steps
- [ ] [[dsa/digit-dp|Digit DP]]: counting numbers digit by digit
- [ ] [[dsa/competitive-programming/index|Competitive Programming]]: contest-level structures and algorithms, picked from the constraints

## Python

From the object model to concurrency.

- [ ] [[python/object-model-and-data-model|Object Model and Data Model]]: how everything in Python is an object
- [ ] [[python/python-containers|Python Containers]]: lists, dicts, and sets inside
- [ ] [[python/builtin-complexity|Builtin Complexity]]: the cost of common operations
- [ ] [[python/python-idioms|Python Idioms]]: writing code the Python way
- [ ] [[python/string-formatting|String Formatting]]: f-strings and friends
- [ ] [[python/numerics|Numerics]]: ints, floats, and decimals
- [ ] [[python/function-defaults-and-closures|Function Defaults and Closures]]: how functions capture state
- [ ] [[python/decorators|Decorators]]: wrapping functions
- [ ] [[python/decorator-patterns|Decorator Patterns]]: common decorator recipes
- [ ] [[python/iterators-and-generators|Iterators and Generators]]: lazy sequences
- [ ] [[python/dataclasses|Dataclasses]]: simple record types
- [ ] [[python/typing|Typing]]: type hints and checkers
- [ ] [[python/cpython-execution|CPython Execution]]: bytecode and the interpreter loop
- [ ] [[python/memory-management-and-garbage-collection|Memory Management and Garbage Collection]]: reference counts and cycles
- [ ] [[python/global-interpreter-lock-(GIL)|Global Interpreter Lock (GIL)]]: why threads don't run Python in parallel
- [ ] [[python/thread-safety|Thread Safety]]: what is and isn't atomic
- [ ] [[python/multiprocessing|Multiprocessing]]: parallelism across processes
- [ ] [[os-networking/coroutines|Coroutines]]: functions that pause and resume
- [ ] [[python/event-loop|Event Loop]]: how async tasks get scheduled
- [ ] [[python/asyncio|Asyncio]]: the standard async library
- [ ] [[python/bounded-worker-pool|Bounded Worker Pool]]: limiting concurrent work
- [ ] [[python/python-gotchas|Python Gotchas]]: surprises to watch for

## C++

Ownership, lifetime, and threads.

- [ ] [[cpp/object-lifetime|Object Lifetime]]: when objects are born and die
- [ ] [[cpp/value-categories|Value Categories]]: lvalues, rvalues, and why they matter
- [ ] [[cpp/move-semantics|Move Semantics]]: transferring resources cheaply
- [ ] [[cpp/memory-and-raii|Memory and RAII]]: tying resources to scope
- [ ] [[cpp/vector-internals|Vector Internals]]: how a growable array works
- [ ] [[cpp/concurrency|C++ Concurrency]]: threads, mutexes, and atomics

