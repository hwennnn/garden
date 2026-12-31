---
title: Number Theory
tags: [dsa]
date: 2026-10-26
aliases: [GCD, sieve, binary exponentiation]
description: "Binary exponentiation, Euclid's gcd, trial division, and the sieve of Eratosthenes, with the cost of each."
---

**Number theory** in coding problems mostly means three tools: fast powers, the greatest common divisor, and finding primes. Each one turns a slow brute-force loop into something logarithmic or close to linear.

## Fast powers

**Binary exponentiation** computes aⁿ with O(log n) multiplications instead of n. Write n in binary. Square the base at each step, and multiply it into the result when the current bit of n is 1.

```python
def binpow(a, n):
    r = 1
    while n:
        if n & 1:
            r *= a
        a *= a
        n >>= 1
    return r
```

For 3¹³, 13 is `1101` in binary, so the result is 3⁸ · 3⁴ · 3¹. The loop runs 4 times instead of multiplying 12 times. Extra space is O(1).

## GCD and LCM

The **gcd** is the largest number that divides both inputs. Euclid's algorithm repeats `(a, b) → (b, a mod b)` until b is 0.

| a | b | a mod b |
|---|---|---|
| 252 | 105 | 42 |
| 105 | 42 | 21 |
| 42 | 21 | 0 |

So gcd(252, 105) = 21. It runs in O(log min(a, b)) steps, and consecutive Fibonacci numbers are the worst case.

The **lcm** is a·b / gcd(a, b). Compute it as `a // gcd(a, b) * b` so the intermediate product stays small.

## Primes

A prime is a whole number above 1 whose only divisors are 1 and itself.

- **Test one number:** try divisors up to √n. Skipping multiples of 2 and 3 (check 5, 7, 11, 13, …) cuts the work further. O(√n).
- **Find all primes up to n:** the **sieve of Eratosthenes** crosses out multiples of each prime, starting from i². Whatever is left is prime. O(n log log n) time, O(n) space. Up to 30 it leaves 2, 3, 5, 7, 11, 13, 17, 19, 23, 29.
- **Factor a number:** divide out 2s, then odd i up to √n. If what remains is above 1, it is a prime factor too. O(√n).

## Going further

Matrix exponentiation for linear recurrences with huge k is on [[dsa/competitive-programming/math-and-games|Matrix Exponentiation and Grundy Numbers]].

## Sources

- [cp-algorithms, binary exponentiation](https://cp-algorithms.com/algebra/binary-exp.html)
- [cp-algorithms, Euclid](https://cp-algorithms.com/algebra/euclid-algorithm.html)
- [cp-algorithms, sieve of Eratosthenes](https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html)
- [GeeksforGeeks, prime factors](https://www.geeksforgeeks.org/print-all-prime-factors-of-a-given-number/)
