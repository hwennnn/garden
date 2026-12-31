---
title: XOR Trie
tags: [dsa]
date: 2026-10-26
aliases: [binary trie]
description: "An XOR trie stores integers bit by bit and finds the maximum XOR with a query by preferring the opposite bit at each level."
---

An **XOR trie** (binary trie) is a [[Trie]] whose edges are bits instead of characters. It stores integers from the highest bit down, and answers "which stored number gives the largest XOR with `x`?" in O(number of bits).

## Why preferring the opposite bit works

XOR gives 1 where two bits differ. A higher bit is worth more than all lower bits together, so you want the top bit of the result to be 1 first, then the next, and so on.

So walk down from the high bit. At each level, take the child with the **opposite** bit of `x` if it exists. If it does not, take the same bit and accept a 0 there.

## Code

Store the trie as a flat list of `[child0, child1]` pairs. Index 0 is the root, and 0 also means "no child".

```python
B = 4                                 # bits per number

def insert(t, x):
    node = 0
    for b in range(B - 1, -1, -1):
        bit = (x >> b) & 1
        if t[node][bit] == 0:
            t.append([0, 0])
            t[node][bit] = len(t) - 1
        node = t[node][bit]

def max_xor(t, x):
    node, res = 0, 0
    for b in range(B - 1, -1, -1):
        bit = (x >> b) & 1
        if t[node][bit ^ 1]:
            res |= 1 << b
            node = t[node][bit ^ 1]
        else:
            node = t[node][bit]
    return res
```

Start with `t = [[0, 0]]`. Set `B` to cover the largest value, for example 30 for numbers below 2^30.

## Worked example

Numbers `3, 10, 5, 8` are `0011, 1010, 0101, 1000`. Insert them one at a time and query each new number against the ones before it.

When 5 (`0101`) arrives, only 3 and 10 are stored. The walk wants `1` at the top bit and finds 10. Next it wants `0`, then `1`, then `0`, and `1010` matches all four. So `5 ^ 10 = 1111 = 15`, the best pair. A brute-force check over all pairs agrees.

## Going further

A version with counts that supports deletes, and the prefix-XOR trick for the best subarray XOR, are on [[dsa/competitive-programming/trees-and-sets|XOR Tries, Weighted DSU and LCA]].
