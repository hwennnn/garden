---
title: String Hashing, KMP and Z-Function
description: "Rolling hashes that survive anti-hash tests, plus the prefix function and Z-function for exact matching, each with a tested Python template."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

Three tools cover most string problems in O(n). Hashing compares any two substrings in O(1) but can be wrong with tiny probability. KMP and the Z-function are exact and work on the borders and prefixes of a string.

```mermaid
flowchart TD
  S[String problem] --> E{Exact pattern match or border question?}
  E -- yes --> K[Prefix function or Z-function]
  E -- no, compare many substrings --> H[Double rolling hash]
```

The single-hash version is on [[dsa/rabin-karp|Rabin-Karp]].

## Rolling hash (double mod, random base)

**When:** many substring comparisons: "are `s[a:b]` and `s[c:d]` equal?", longest repeated substring with binary search, palindromes, counting distinct substrings of one length. n up to about 10^6.

**Idea:** treat the string as a number in base B modulo M. Prefix hashes let you read any substring hash in O(1). Two strings that differ collide with probability about 1/M. With 10^6 strings compared to each other, one 10^9 modulus is almost sure to collide, so use two moduli, which acts like one modulus near 10^18 ([cp-algorithms](https://cp-algorithms.com/string/string-hashing.html)). A fixed base and modulus can be broken on purpose by a crafted test. Picking the base at random at runtime makes that impossible to plan ([Codeforces: anti-hash tests](https://codeforces.com/blog/entry/60442)).

```python
import random

M1, M2 = 1_000_000_007, 998_244_353
B1, B2 = random.randrange(256, M1), random.randrange(256, M2)

class Hasher:
    def __init__(self, s):
        n = len(s)
        self.h1, self.h2 = h1, h2 = [0] * (n + 1), [0] * (n + 1)
        self.p1, self.p2 = p1, p2 = [1] * (n + 1), [1] * (n + 1)
        for i, c in enumerate(map(ord, s)):
            h1[i + 1] = (h1[i] * B1 + c) % M1
            h2[i + 1] = (h2[i] * B2 + c) % M2
            p1[i + 1] = p1[i] * B1 % M1
            p2[i + 1] = p2[i] * B2 % M2

    def get(self, l, r):              # hash of s[l:r]
        return ((self.h1[r] - self.h1[l] * self.p1[r - l]) % M1,
                (self.h2[r] - self.h2[l] * self.p2[r - l]) % M2)
```

**Pitfalls:**
- Hashing modulo 2^64 (letting the integer overflow) is broken by the Thue–Morse string for every base ([Codeforces: anti-hash tests](https://codeforces.com/blog/entry/60442)).
- Only compare hashes of substrings with the same length. Equal hashes mean nothing when the lengths differ.
- Python's own `dict` and `set` hash an integer to itself, so crafted keys can make them slow. XOR keys with a random number, or use strings, whose hash is salted with a random value per process ([Codeforces: anti-hash-table tests in Python](https://codeforces.com/blog/entry/101817), [Python docs](https://docs.python.org/3/reference/datamodel.html#object.__hash__)).

## Prefix function (KMP)

**When:** find every occurrence of a pattern, the shortest period of a string, or the longest prefix that is also a suffix. Any n, always O(n).

**Idea:** `pi[i]` is the length of the longest proper prefix of `s[:i+1]` that is also its suffix. When the next character does not match, fall back to `pi[j-1]` instead of starting over. Each step moves `j` up by at most one, so the total is O(n) ([cp-algorithms](https://cp-algorithms.com/string/prefix-function.html)). To search, run it on `pattern + separator + text` and look for values equal to the pattern length.

```python
def prefix_function(s):
    pi = [0] * len(s)
    for i in range(1, len(s)):
        j = pi[i - 1]
        while j and s[i] != s[j]:
            j = pi[j - 1]
        if s[i] == s[j]:
            j += 1
        pi[i] = j
    return pi

def find_all(p, t):                   # start indexes of p in t
    pi = prefix_function(list(p) + [None] + list(t))
    return [i - 2 * len(p) for i in range(len(pi)) if pi[i] == len(p)]
```

**Pitfalls:**
- The separator must not appear in either string. `None` in a list is always safe.
- The shortest period is `n - pi[n-1]`, but it only tiles the string exactly when it divides n.

## Z-function

**When:** the same questions as KMP, when "how far does the prefix match starting here?" is the more natural view, for example comparing every suffix with the whole string.

**Idea:** `z[i]` is the length of the longest common prefix of `s` and `s[i:]`. Keep the rightmost match window `[l, r)`. Inside it, start from the value already known at the mirrored position, then extend by comparing. This is O(n) ([cp-algorithms](https://cp-algorithms.com/string/z-function.html)).

```python
def z_function(s):
    n = len(s)
    z, l, r = [0] * n, 0, 0
    for i in range(1, n):
        if i < r:
            z[i] = min(r - i, z[i - l])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]
    return z
```

**Pitfalls:**
- `z[0]` is left as 0 by convention. Some problems want it to be n.
- Forgetting the `min(r - i, ...)` cap reads past the known window and gives wrong answers.

> [!important]
> Use KMP or Z when exactness matters and the question is about prefixes. Use a double hash with a random base when you need to compare arbitrary substrings.

## Sources

- [cp-algorithms: string hashing](https://cp-algorithms.com/string/string-hashing.html)
- [Codeforces: the mathematics behind rolling hashes and anti-hash tests](https://codeforces.com/blog/entry/60442)
- [Codeforces: anti-hash-table tests in Python](https://codeforces.com/blog/entry/101817)
- [cp-algorithms: prefix function](https://cp-algorithms.com/string/prefix-function.html)
- [cp-algorithms: Z-function](https://cp-algorithms.com/string/z-function.html)
