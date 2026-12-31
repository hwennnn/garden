---
title: Knapsack
tags: [dsa]
date: 2026-10-26
description: "Knapsack problems pick items under a capacity limit to maximize value. The variants differ by how many times an item may be taken, and by extra limits, groups or prerequisites."
---

**Knapsack** problems choose items, each with a weight and a value, to get the most value without going over a capacity. It is one of the most common shapes of [[Dynamic Programming]].

The state is `dp[c]`: the best value using capacity `c`. For each item there are two choices: skip it, or take it and add its value to `dp[c - w]`.

## 0/1 vs complete

The two basic forms use the same one-line update. Only the loop direction changes.

```python
def knapsack(items, cap, unlimited=False):
    dp = [0] * (cap + 1)
    for w, v in items:
        caps = range(w, cap + 1) if unlimited else range(cap, w - 1, -1)
        for c in caps:
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[cap]
```

With items `(weight, value)` of `(1, 1), (3, 4), (4, 5)` and capacity 6:

- **0/1** (each item at most once) gives 6, from weights 1 + 4.
- **Complete** (unlimited copies) gives 8, from two copies of weight 3.

Why the direction matters: walking capacity downward means `dp[c - w]` has not been touched by this item yet, so the item is used at most once. Walking upward reads a cell this item already updated, which lets it be taken again.

## The other variants

| Variant | What changes | How to handle it |
|---|---|---|
| Multiple | Each item has a limited count | Split the count into bundles of 1, 2, 4, ... and treat each bundle as a 0/1 item |
| Mixed | Some items 0/1, some unlimited, some limited | Apply the matching loop per item |
| Two costs | Each item uses two resources, like time and money | Add a second capacity index; for 0/1, walk both downward |
| Groups | At most one item from each group | One downward pass per group, trying every member inside it |
| Prerequisites | An add-on needs its main item | Treat items as a tree; solve add-ons first, then merge into the parent |
| Generalized | An item's value depends on how much capacity it gets | Try each possible capacity assignment for that item |

The bundle trick works because powers of two can add up to any count. A count of 13 becomes bundles of 1, 2, 4 and 6, which is 4 items instead of 13.

> [!important]
> If a problem says "choose a subset under a limit to maximize or count something", it is probably a knapsack. Decide first whether items can repeat, because that picks the loop direction.

## Sources

- [背包 DP 基础 (OI Wiki, knapsack basics)](https://oi-wiki.org/dp/knapsack/basic/)
- [背包 DP 进阶 (OI Wiki, advanced knapsack)](https://oi-wiki.org/dp/knapsack/advanced/)
