---
title: Stored Procedures
tags: [databases]
date: 2026-10-26
description: SQL stored in the database and run as one unit, with functions that return and procedures that can commit.
aliases: [stored procedure]
---

A stored procedure is a named block of SQL that lives inside the database and runs as one unit. Instead of the app sending five statements over the network, it sends one `CALL`.

## Why use one?

- **Less network traffic.** Many statements run on the server in one round trip.
- **Tighter permissions.** You can let a user run the procedure without giving them direct access to the tables it touches.
- **One place for shared logic.** Every app that calls it gets the same rules.

## Function vs procedure

PostgreSQL has both, and they differ in two ways.

| | Function | Procedure |
|---|---|---|
| How you run it | inside a query, `SELECT grade(85)` | on its own, `CALL transfer(...)` |
| Result | returns a value (a scalar, a row, a set of rows, a table, or `void`) | returns nothing, but can hand back `OUT` parameters |
| Transactions | can't commit or roll back | can commit or roll back partway through |

A function fits a calculation, like turning a mark into a letter grade with `CASE`. A procedure fits an action, like moving money between two accounts:

```sql
CREATE PROCEDURE transfer(src int, dst int, amount numeric)
LANGUAGE sql
AS $$
  UPDATE accounts SET balance = balance - amount WHERE id = src;
  UPDATE accounts SET balance = balance + amount WHERE id = dst;
$$;

CALL transfer(1, 2, 100.00);
```

For loops, variables and branches inside the body, write it in [[PLpgSQL]] instead of plain SQL. [[SQL Triggers]] are functions the database calls for you when a row changes.

## Sources

- [PostgreSQL CREATE PROCEDURE](https://www.postgresql.org/docs/current/sql-createprocedure.html)
- [PostgreSQL CREATE FUNCTION](https://www.postgresql.org/docs/current/sql-createfunction.html)
- [PostgreSQL transaction management in procedures](https://www.postgresql.org/docs/current/plpgsql-transactions.html)
