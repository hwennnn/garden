---
title: SQL Basics
tags: [databases]
date: 2026-10-26
description: Keys, foreign keys, NULL handling, constraints and the set operations UNION, INTERSECT and EXCEPT.
---

SQL tables come with rules, called constraints, that the database checks on every write. Get them right and bad data can't get in, no matter which app writes it.

## Constraints by example

A small game store:

```sql
CREATE TABLE customers (
  id    INTEGER PRIMARY KEY,
  email TEXT UNIQUE NOT NULL
);
CREATE TABLE games (
  name    TEXT,
  version TEXT,
  price   NUMERIC NOT NULL CHECK (price >= 0),
  PRIMARY KEY (name, version)
);
CREATE TABLE downloads (
  customer_id INTEGER REFERENCES customers(id) ON DELETE CASCADE,
  name TEXT, version TEXT,
  FOREIGN KEY (name, version) REFERENCES games(name, version)
);
```

- **`PRIMARY KEY`** identifies a row. It can be one column (`id`) or a pair (`name, version`).
- **`REFERENCES` / `FOREIGN KEY`** says a value must exist in another table. A download for customer 2 fails if there is no customer 2.
- **`UNIQUE`** and **`NOT NULL`** do what they say. Inserting a customer with a `NULL` email fails.
- **`CHECK`** runs a test on each row. A game priced at -5 fails.
- **`ON DELETE CASCADE`** deletes a customer's downloads when the customer is deleted.

## NULL is not a value

`NULL` means "unknown", and it leaks into everything. `COUNT(*)` counts rows, but `COUNT(email)` skips rows where `email` is `NULL`. `COALESCE(a, b)` returns the first non-null argument, which is the usual way to supply a default.

## Set operations

`UNION`, `INTERSECT` and `EXCEPT` combine two queries with the same columns, like set union, intersection and difference. `UNION` removes duplicates, while `UNION ALL` keeps them and is cheaper. The formal versions are on [[Relational Algebra]].

## Habits that help

- Make columns `NOT NULL` unless you have a reason not to.
- Decide on purpose which foreign keys should cascade. Don't cascade by default, because one delete can then wipe out a lot of rows.
- A **deferred** constraint is checked at commit, not after each statement. Use it when rows reference each other and must be inserted together.

Isolation and locks are on [[Isolation Levels]] and [[Locking]].

## Sources

- [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [PostgreSQL combining queries](https://www.postgresql.org/docs/current/queries-union.html)
- [PostgreSQL SET CONSTRAINTS](https://www.postgresql.org/docs/current/sql-set-constraints.html)
