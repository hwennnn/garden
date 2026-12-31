---
title: Matrix Exponentiation and Grundy Numbers
description: "Raising a transition matrix to a huge power for linear recurrences, and Sprague-Grundy values for sums of impartial games, with tested Python templates."
tags: [dsa, competitive-programming]
date: 2026-11-21
---

These two math tools turn a search that is far too big into a small calculation. Matrix exponentiation jumps a linear recurrence forward 10^18 steps in O(log k) matrix products. Grundy numbers turn a sum of games into one XOR.

```mermaid
flowchart LR
  A["k up to 10^18, next state is linear in the last few"] --> M[Matrix power: O size^3 log k]
  B["Several independent games, players alternate"] --> G[Grundy value per game] --> X[XOR them: nonzero means first player wins]
```

Modular arithmetic basics are on [[dsa/number-theory|Number Theory]], and the same doubling idea is on [[dsa/binary-lifting|Binary Lifting]].

## Matrix exponentiation

**When:** k is huge (up to 10^18) and each state is a fixed linear combination of the previous few: Fibonacci-like recurrences, counting walks of length k in a small graph, or a small DP repeated k times. The state size must be small, say up to about 50.

**Idea:** write one step as `state_next = M · state`. Then k steps are `M^k · state`. Matrix products are associative, so binary exponentiation computes `M^k` with O(log k) products, O(s³ log k) in total for an s × s matrix ([cp-algorithms](https://cp-algorithms.com/algebra/binary-exp.html)).

```python
def mat_mul(A, B, mod):
    Bt = list(zip(*B))
    return [[sum(a * b for a, b in zip(row, col)) % mod for col in Bt] for row in A]

def mat_pow(M, e, mod):
    R = [[int(i == j) for j in range(len(M))] for i in range(len(M))]
    while e:
        if e & 1:
            R = mat_mul(R, M, mod)
        M = mat_mul(M, M, mod)
        e >>= 1
    return R

# Fibonacci: [[1, 1], [1, 0]]^k = [[F(k+1), F(k)], [F(k), F(k-1)]]
fib = lambda k, mod: mat_pow([[1, 1], [1, 0]], k, mod)[0][1]
```

**Pitfalls:**
- Off by one in the power. Check k = 0, 1 and 2 by hand.
- Python's big integers hide overflow, but they slow down sharply if you forget the `% mod`.
- A constant term (like `+ 1` each step) needs an extra row and column holding 1.
- s = 100 costs about 10^6 multiplications per product, and k near 10^18 needs up to about 120 products. That is slow in pure Python.

## Grundy numbers (Sprague–Grundy)

**When:** two players alternate, both have the same moves (an impartial game), the player who cannot move loses, and the position splits into independent parts: several piles, several tokens, several boards.

**Idea:** every position has a Grundy value, the mex (smallest non-negative integer not present) of the values of positions one move away. A losing position has value 0. A sum of independent games is a first-player win exactly when the XOR of the parts' values is non-zero ([cp-algorithms](https://cp-algorithms.com/game_theory/sprague-grundy-nim.html), [Wikipedia](https://en.wikipedia.org/wiki/Sprague%E2%80%93Grundy_theorem)). If a move splits one part into two, that option's value is the XOR of the two pieces.

```python
def grundy_table(limit, moves):
    """g[x] for one pile of x stones where a move removes m in moves."""
    g = [0] * (limit + 1)
    for x in range(1, limit + 1):
        seen = {g[x - m] for m in moves if m <= x}
        v = 0
        while v in seen:
            v += 1
        g[x] = v
    return g

def first_player_wins(piles, moves):
    g = grundy_table(max(piles), moves)
    total = 0
    for p in piles:
        total ^= g[p]
    return total != 0
```

**Pitfalls:**
- The XOR rule is for normal play (no move means you lose). In misère play the last mover loses. Misère Nim is close to normal Nim, but the plain XOR test is not the whole answer.
- When values are too large to tabulate, print the first few hundred Grundy values and look for a period.
- Games where the two players have different moves are not impartial, and Grundy values do not apply.

> [!important]
> Huge k with a linear step: matrix power. Independent impartial games: compute one Grundy value per part and XOR.

## Sources

- [cp-algorithms: binary exponentiation (matrices, Fibonacci)](https://cp-algorithms.com/algebra/binary-exp.html)
- [cp-algorithms: Sprague-Grundy theorem and Nim](https://cp-algorithms.com/game_theory/sprague-grundy-nim.html)
- [Wikipedia: Sprague–Grundy theorem](https://en.wikipedia.org/wiki/Sprague%E2%80%93Grundy_theorem)
