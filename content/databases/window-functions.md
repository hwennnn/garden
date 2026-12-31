---
title: Window Functions
tags: [databases]
date: 2026-10-26
description: A window function computes across related rows and still returns every input row.
---

A window function computes a value from a group of related rows but keeps every row in the output. `GROUP BY` (see [[SQL Basics]]) collapses each group into one row. A window function lets you show "this salary next to the department average" or "this order next to the running total" without losing the row itself.

You write one by adding `OVER (...)` after a function or aggregate. Without `OVER`, `sum` returns one row. With `OVER`, it returns one value per row.

## A small example

Five employees, two departments:

```sql
SELECT name, dept, salary,
  avg(salary)  OVER (PARTITION BY dept)                    AS dept_avg,
  rank()       OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk
FROM emp;
```

| name | dept | salary | dept_avg | rnk |
|---|---|---|---|---|
| Ann | eng | 100 | 90 | 1 |
| Bob | eng | 90 | 90 | 2 |
| Cat | eng | 90 | 90 | 2 |
| Dee | eng | 80 | 90 | 4 |
| Eve | ops | 60 | 60 | 1 |

Every row stays. Each row also gets its department's average and its place in the department.

## The three parts of `OVER`

```mermaid
flowchart LR
  Rows[rows after WHERE, GROUP BY, HAVING] --> P[PARTITION BY: split into groups]
  P --> O[ORDER BY: sort inside each group]
  O --> F[frame: rows the function sees for this row]
```

- **`PARTITION BY`** splits rows into groups. A row's value uses only its own group. Leave it out and the whole result is one group.
- **`ORDER BY`** sorts rows inside each group. It doesn't have to match the query's final order. Rows it can't tell apart are called **peers**.
- **The frame** is the slice of the group that `sum`, `avg`, `first_value` and friends actually read. It moves as the current row moves.

The window only sees rows that survive `FROM`, `WHERE`, `GROUP BY` and `HAVING`. A row dropped by `WHERE` is invisible to it.

## Ranking: `row_number`, `rank`, `dense_rank`

With salaries 100, 90, 90, 80 sorted high to low:

| name | salary | row_number | rank | dense_rank |
|---|---|---|---|---|
| Ann | 100 | 1 | 1 | 1 |
| Bob | 90 | 2 | 2 | 2 |
| Cat | 90 | 3 | 2 | 2 |
| Dee | 80 | 4 | 4 | 3 |

- `row_number` always counts 1, 2, 3. Ties get an arbitrary order, so add another sort key if the winner must be stable.
- `rank` gives peers the same number and then skips (2, 2, 4).
- `dense_rank` gives peers the same number and doesn't skip (2, 2, 3).

## The default frame surprise

With an `ORDER BY`, the default frame runs from the start of the group to the current row's **last peer**. So peers share a running total. Here it is on three rows (Bob 90, Cat 90, Ann 100):

| name | salary | `sum(salary) OVER (ORDER BY salary)` | with `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` |
|---|---|---|---|
| Bob | 90 | 180 | 90 |
| Cat | 90 | 180 | 180 |
| Ann | 100 | 280 | 280 |

Use `ROWS` when each row should count only itself and the rows before it. `ROWS` counts physical rows, `RANGE` measures distance on the sort value (a date column can use an interval), and `GROUPS` counts peer groups.

Without any `ORDER BY`, every row is a peer of every other, so `sum(salary) OVER ()` repeats the grand total on every row.

> [!important]
> With the default frame, `last_value` returns the last peer of the current row, not the last row of the group. Extend the frame to `UNBOUNDED FOLLOWING` to get the true end.

## Filtering on a window result

You can't put a window function in `WHERE`, because `WHERE` runs first. Wrap the query and filter outside it. This keeps the top earner per department:

```sql
SELECT name, dept, salary
FROM (
  SELECT name, dept, salary,
    rank() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk
  FROM emp
) ranked
WHERE rnk = 1;
```

On the five employees above it returns Ann (eng, 100) and Eve (ops, 60).

`FILTER (WHERE ...)` is different: it drops input rows before an aggregate sees them.

## Sources

- [PostgreSQL tutorial: window functions](https://www.postgresql.org/docs/current/tutorial-window.html)
- [PostgreSQL window function reference](https://www.postgresql.org/docs/current/functions-window.html)
- [PostgreSQL window call syntax and frames](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS)
