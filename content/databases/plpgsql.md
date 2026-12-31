---
title: PLpgSQL
tags: [databases]
date: 2026-10-26
description: PostgreSQL's procedural language, which adds variables, branches, loops and cursors around SQL.
aliases: [pgSQL control structures, PL/pgSQL]
---

PL/pgSQL is PostgreSQL's built-in procedural language. It wraps SQL with the things a single statement lacks: variables, `IF`, loops and cursors. You use it to write the body of a function, a [[Stored Procedures|procedure]] or a [[SQL Triggers|trigger]].

## The building blocks

- **Variables.** Declare them in a `DECLARE` section, like `total integer := 0;`, and assign with `:=`.
- **Branches.** `IF ... THEN`, `ELSIF`, `ELSE`, `END IF`.
- **Loops.** `LOOP ... END LOOP` runs until `EXIT WHEN` is true. `WHILE cond LOOP` checks first. `FOR i IN 1..n LOOP` counts.
- **Cursors.** A cursor walks a query's rows one at a time: `OPEN`, then `FETCH` in a loop, `EXIT WHEN NOT FOUND`, then `CLOSE`.

## Example: sum from 1 to n

```sql
CREATE FUNCTION sum_to(n integer) RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  total integer := 0;
BEGIN
  FOR i IN 1..n LOOP
    total := total + i;
  END LOOP;
  RETURN total;
END;
$$;

SELECT sum_to(4);  -- 10
```

The loop variable `i` in a `FOR` loop is declared for you. For most set-based work, a single SQL query is still faster and shorter than a loop. Reach for PL/pgSQL when the logic really is step by step.

## Sources

- [PL/pgSQL control structures](https://www.postgresql.org/docs/current/plpgsql-control-structures.html)
- [PL/pgSQL declarations](https://www.postgresql.org/docs/current/plpgsql-declarations.html)
- [PL/pgSQL cursors](https://www.postgresql.org/docs/current/plpgsql-cursors.html)
