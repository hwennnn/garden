---
title: Monotonic Stack
tags: [dsa]
date: 2026-10-26
aliases: [next greater element]
description: "A monotonic stack pushes and pops each index once, so the next greater or smaller element is an O(n) scan."
---

A **monotonic stack** stores indexes whose values stay increasing or decreasing. Each index is pushed once and popped once, so the scan is O(n).

## Next greater

Keep a decreasing stack. When `x` is greater than the value at the top, that top's next greater element is `x`. The loop below writes that answer as it pops.

```python
res, st = [-1] * len(a), []
for i, x in enumerate(a):
    while st and a[st[-1]] < x:
        res[st.pop()] = x
    st.append(i)
```

## Which operator

"Inside" means the answer is written when an index is popped. "Outside" means the answer is the new top after the pops, for the current index.

| Problem | Stack | Pop while | Where the answer is written |
|---|---|---|---|
| Next greater | decreasing, equals allowed | top < current | inside the loop |
| Previous greater | decreasing, strict | top <= current | outside the loop |
| Next smaller | increasing, equals allowed | top > current | inside the loop |
| Previous smaller | increasing, strict | top >= current | outside the loop |

A histogram contribution uses a strict bound on one side and a non-strict bound on the other, so each subarray is counted once. A lexicographic "remove duplicate letters" stack is a different use. It pops a larger letter when that letter still appears later.

Space is O(n) for the stack and the answer array.

## Worked example

Next greater for `a = [2, 1, 5, 3]`:

```text
i=0 x=2  stack []        -> push 0          stack [0]
i=1 x=1  a[0]=2 > 1      -> push 1          stack [0, 1]
i=2 x=5  pop 1 (res=5), pop 0 (res=5), push stack [2]
i=3 x=3  a[2]=5 > 3      -> push 3          stack [2, 3]
end: indexes 2 and 3 never popped -> -1
res = [5, 5, -1, -1]
```

## Going further

The sliding-window deque and counting subarray minimums are on [[dsa/competitive-programming/containers|Stacks, Deques, Heaps and Ordered Sets]].

## Sources

- [Monotonic stack template and problems (LeetCode Discuss)](https://leetcode.com/discuss/study-guide/2347639/A-comprehensive-guide-and-template-for-monotonic-stack-based-problems)
