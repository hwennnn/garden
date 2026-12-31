---
title: Third Normal Form
tags: [databases]
date: 2026-10-26
description: A relation is in 3NF when every functional dependency has a superkey on the left or only key attributes on the right.
aliases: [3NF]
---

A table is in third normal form (3NF) when no non-key column depends on something other than a key. Formally, for every non-trivial [[Functional Dependencies|functional dependency]] X → A (with one attribute on the right), either X is a superkey or A is a **prime** attribute, meaning it's part of some candidate key.

## A quick example

Take `Orders(order_id, customer_id, customer_city)` with key `order_id`. The dependency `customer_id → customer_city` breaks 3NF: `customer_id` isn't a superkey and `customer_city` isn't prime. Every order repeats the city, and changing it means editing many rows. Split it into `Orders(order_id, customer_id)` and `Customers(customer_id, customer_city)`.

## 3NF vs BCNF

[[Boyce-Codd Normal Form]] is stricter: it drops the "or A is prime" escape. Every BCNF table is in 3NF, but not the other way round.

| | 3NF | BCNF |
|---|---|---|
| Redundancy | a little can remain | none from functional dependencies |
| Lossless join | always possible | always possible |
| Keeps every dependency | always possible | not always |

That last row is why 3NF is often the practical target.

## How to decompose into 3NF

1. Find a **minimal basis** (also called a canonical cover): one attribute on each right side, no redundant dependency, no redundant attribute on a left side.
2. Group dependencies that share a left side.
3. Make one table per group, holding the left side plus all its right sides.
4. If no table contains a candidate key of the original, add one that does.
5. Drop any table whose columns are a subset of another's.
