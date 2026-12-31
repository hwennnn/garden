---
title: Relational Algebra
tags: [databases]
date: 2026-10-26
description: Set operations on relations, from selection and projection through joins and outer joins.
---

Relational algebra is a small set of operations that take tables (relations) and return new tables. It is the math underneath SQL: a query planner turns SQL into a tree of these operations. The SQL spelling of each idea is on [[SQL Basics]].

A relation is a set of rows, so it has no duplicate rows and no row order.

## The running example

**Students**

| id | name | dept |
|---|---|---|
| 1 | Ana | CS |
| 2 | Ben | Math |
| 3 | Cai | Art |

**Depts**

| dept | building |
|---|---|
| CS | Gates |
| Math | Wean |

## Narrowing one table

- **Selection** $\sigma_{c}(R)$ keeps the rows where condition $c$ is true. The columns stay the same. $\sigma_{dept = 'CS'}(Students)$ returns only Ana's row. SQL: `WHERE`.
- **Projection** $\pi_{l}(R)$ keeps only the listed columns. Because the result is a set, duplicate rows collapse into one. $\pi_{dept}(Students)$ returns CS, Math, Art. If two students were in CS, CS would still appear once. SQL: the `SELECT` list, with `DISTINCT`.
- **Renaming** $\rho$ changes a table or column name and nothing else. It matters when you join a table with itself.

## Combining two tables

**Union, intersection and difference** need both sides to be *union-compatible*: the same number of columns, with matching types in the same order.

The **cross product** $R \times S$ pairs every row of R with every row of S. Students × Depts has 3 × 2 = 6 rows. Column names must not clash, so rename first if they do.

A **theta join** is a cross product followed by a selection on some condition. An **equi join** is a theta join whose condition only uses equality. A **natural join** $R \bowtie S$ matches on every column the two share and keeps that column once. With no shared columns it is just a cross product.

$Students \bowtie Depts$ matches on `dept`:

| id | name | dept | building |
|---|---|---|---|
| 1 | Ana | CS | Gates |
| 2 | Ben | Math | Wean |

Cai disappears because no department row says Art.

## Outer joins

An outer join keeps rows that found no match and fills the missing side with NULL.

- **Left outer join:** keep every row of the left table.
- **Right outer join:** keep every row of the right table.
- **Full outer join:** keep every row of both.

A left outer join of Students with Depts adds Cai back as `3, Cai, Art, NULL`.

```mermaid
flowchart LR
  S[Students] --> J[natural join on dept]
  D[Depts] --> J
  J --> Sel[select building = 'Gates']
  Sel --> P[project name]
  P --> R[Ana]
```

The diagram reads "names of students whose department is in Gates": $\pi_{name}(\sigma_{building = 'Gates'}(Students \bowtie Depts))$.

## Sources

- [Relational algebra (Wikipedia)](https://en.wikipedia.org/wiki/Relational_algebra)
