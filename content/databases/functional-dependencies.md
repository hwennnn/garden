---
title: Functional Dependencies
tags: [databases]
date: 2026-10-26
description: When agreement on X forces agreement on Y, and how closure, keys, and Armstrong's axioms follow.
aliases: [functional dependency, FD]
---

A functional dependency X → Y says: any two rows that agree on X also agree on Y. X and Y can be sets of columns. For example, `customer_id → customer_city` means one customer has one city.

An FD comes from a business rule, not from the rows you happen to have today. A table can match a rule by luck and still break it tomorrow. Normal forms such as [[Third Normal Form]] and [[Boyce-Codd Normal Form]] are defined in terms of FDs and keys, and normalizing a table means splitting it along its FDs.

## Armstrong's axioms

Three rules let you derive every FD that follows from a given set, and nothing false:

- **Reflexivity:** if Y is a subset of X, then X → Y.
- **Augmentation:** X → Y implies XZ → YZ.
- **Transitivity:** X → Y and Y → Z imply X → Z.

Three handy rules follow from those:

- **Union:** X → Y and X → Z imply X → YZ.
- **Decomposition:** X → YZ implies X → Y and X → Z.
- **Pseudo-transitivity:** X → Y and YZ → W imply XZ → W.

## Closure and keys

The closure X⁺ is every column that X decides. To compute it, start with X. Whenever an FD's left side is inside the set, add its right side. Stop when nothing new gets added.

- A **superkey** is a set whose closure is the whole table.
- A **candidate key** is a minimal superkey: drop any column and it stops being one.
- A **prime** column belongs to some candidate key. The rest are non-prime.

## Worked example

Take R(A, B, C, D) with AB → C, AD → B and B → D.

A never appears on a right side, so nothing else can produce it. A must be in every key. Now try A with each other column:

| Start | Steps | Closure | Key? |
|---|---|---|---|
| AB | AB → C, then B → D | ABCD | yes |
| AD | AD → B, then AB → C | ABCD | yes |
| AC | no FD applies | AC | no |

The candidate keys are AB and AD.

## A real rule

A chain of shops must not charge one customer two prices for the same product, in the same shop, on the same day. As an FD: `customer_id, product_id, shop_id, date → price`.

## Sources

- [Functional dependency (Wikipedia)](https://en.wikipedia.org/wiki/Functional_dependency)
- [Armstrong's axioms (Wikipedia)](https://en.wikipedia.org/wiki/Armstrong%27s_axioms)
