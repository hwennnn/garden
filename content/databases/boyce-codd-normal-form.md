---
title: Boyce-Codd Normal Form
tags: [databases]
date: 2026-10-26
description: A table is in BCNF when the left side of every non-trivial functional dependency is a superkey.
aliases: [BCNF]
---

A table is in Boyce-Codd normal form (BCNF) when every column that decides another column is a key. Formally: for every non-trivial [[Functional Dependencies|functional dependency]] X → Y, X is a superkey.

It is a stricter version of [[Third Normal Form]]. 3NF still allows X → A when A is part of some candidate key. BCNF does not.

## How to spot a violation

Compute the closure X⁺ for the left side of each dependency. If X⁺ is bigger than X but still not every column, X is not a superkey, and the table breaks BCNF.

## Example

Take `Teaching(student, course, instructor)` with two rules:

- Each instructor teaches one course: `instructor → course`.
- A student takes a course from one instructor: `student, course → instructor`.

The candidate keys are `{student, course}` and `{student, instructor}`. The table is in 3NF, because `course` is part of a key. It is not in BCNF, because `instructor` alone is not a superkey. The course name repeats on every row for that instructor.

Split on the violating dependency:

| Table | Columns | Key |
|---|---|---|
| InstructorCourse | instructor, course | instructor |
| StudentInstructor | student, instructor | student, instructor |

Both tables are in BCNF, and joining them gives back the original rows.

## The catch

The rule `student, course → instructor` now spans two tables. Neither table can enforce it alone, so the database cannot stop a student from getting two instructors for one course without a join or a trigger.

| | BCNF | 3NF |
|---|---|---|
| Redundancy from dependencies | none | a little can remain |
| Lossless join | always possible | always possible |
| Keeps every dependency | not always | always possible |

## Decomposing into BCNF

1. Find a dependency X → Y where X⁺ is more than X but not the whole table.
2. Replace the table with two: one holding X⁺, one holding X plus every column outside X⁺.
3. Project the dependencies onto each new table and repeat until no violation is left.

> [!important]
> BCNF removes redundancy but can lose a dependency. When that dependency matters, stop at 3NF.

## Sources

- [Boyce–Codd normal form (Wikipedia)](https://en.wikipedia.org/wiki/Boyce%E2%80%93Codd_normal_form)
