---
title: Binary Search on Answer
tags: [dsa]
date: 2026-10-26
aliases: [first true]
description: "Binary search on the answer guesses a value, checks whether it works, and halves the range of guesses until it finds the smallest one that does."
---

**Binary search on the answer** guesses an answer, checks if it works, and halves the range of guesses. It fits problems that ask for "the smallest X that is enough" or "the largest X that still works", where checking one guess is easy but finding the best one directly is hard.

It only works when the check is monotone: if a capacity of 15 is enough, then 16 is enough too.

## Example: ship packages in D days

Packages with weights `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]` must ship in order within 5 days. What is the smallest daily capacity that works?

The answer lies between the heaviest package (10) and the total (55). Checking one capacity is a single greedy pass:

```python
def days_needed(weights, cap):
    days, load = 1, 0
    for w in weights:
        if load + w > cap:
            days += 1
            load = 0
        load += w
    return days

def ship_within(weights, d):
    return first_true(max(weights), sum(weights),
                      lambda cap: days_needed(weights, cap) <= d)
```

`first_true` is the loop from [[Binary Search]]. It returns 15: capacity 14 needs 6 days, and 15 fits in 5.

The cost is O(n log(range)). Here that is 10 packages times about 6 guesses, instead of trying all 46 capacities.

## Which way does the search move?

- **Smallest value that works** (minimum capacity, minimum speed): a passing guess moves `hi` down. Use first true.
- **Largest value that works** (maximize the smallest gap between items): a passing guess moves `lo` up. Use last true, with `mid` rounded up.

```mermaid
flowchart LR
  G[Guess mid] --> C{check mid}
  C -->|works| K[Keep mid, search the better side]
  C -->|fails| D[Drop mid and the worse side]
  K --> G
  D --> G
```

## Sources

- [Python Powerful Ultimate Binary Search Template](https://leetcode.com/discuss/general-discussion/786126/Python-Powerful-Ultimate-Binary-Search-Template.-Solved-many-problems)
- [Capacity To Ship Packages Within D Days](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/)
