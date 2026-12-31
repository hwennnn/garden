---
title: Rabin-Karp
tags: [dsa]
date: 2026-10-26
aliases: [rolling hash]
description: "Rabin-Karp finds a pattern by comparing rolling hashes, and the window hash updates in O(1) as it slides."
---

**Rabin-Karp** finds a pattern in a text by comparing hashes instead of characters. A rolling hash lets each window's hash come from a prefix table in O(1), so you never re-read the whole window.

## How it works

Treat a string as a number in base p = 31, modulo m = 10⁹+9. Build a prefix hash of the text once. The hash of the slice `t[i:i+S]` is `h[i+S] - h[i]`, which carries an extra factor of p^i. So compare it with the pattern's hash times p^i.

```python
def rabin_karp(s, t, p=31, m=10**9 + 9):
    S, T = len(s), len(t)
    pw = [1] * max(S, T)
    for i in range(1, len(pw)):
        pw[i] = pw[i-1] * p % m
    h = [0] * (T + 1)
    for i, ch in enumerate(t):
        h[i+1] = (h[i] + (ord(ch) - 96) * pw[i]) % m
    hs = sum((ord(ch) - 96) * pw[i] for i, ch in enumerate(s)) % m
    out = []
    for i in range(T - S + 1):
        if (h[i+S] - h[i]) % m == hs * pw[i] % m and t[i:i+S] == s:
            out.append(i)
    return out
```

`rabin_karp("aba", "cabababa")` returns `[1, 3, 5]`, including overlapping matches. The code maps `a` to 1 rather than 0, so "a" and "aa" don't hash the same.

## Why check the string again?

Two different strings can share a hash. A hash match only means "probably equal", so compare the actual characters on a hit. With a large modulus, false hits are rare and the expected time stays O(|T| + |S|). Space is O(|T|).

## When it helps

For one pattern, built-in search is usually just as easy. Rolling hashes pay off when you compare many substrings, such as many patterns at once or finding repeated chunks between documents.

## Going further

Double hashing with a random base, and why fixed hashes can be broken on purpose, are on [[dsa/competitive-programming/strings|String Hashing, KMP and Z-Function]].

## Sources

- [cp-algorithms](https://cp-algorithms.com/string/rabin-karp.html)
