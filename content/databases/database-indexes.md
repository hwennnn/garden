---
title: Database Indexes
tags: [databases]
date: 2026-10-26
description: How primary, clustered, sparse, secondary, and covering indexes trade faster reads for extra writes.
aliases: [database index, clustered index]
---

A database index is an extra structure that lets the database find rows without scanning the whole table. Like a book's index, it makes lookups fast, but every insert, update and delete now has to keep it up to date, and it takes space.

## The kinds you'll meet

- **Primary index.** Built on the primary key. It's unique and sorted, so both "find id 42" and "ids 40 to 50" are fast.
- **Clustered index.** The index *is* the table's physical row order, so a table has only one. InnoDB clusters on the primary key by default, and its leaf pages hold the full rows.
- **Sparse index.** Stores one entry per block, often the block's first key, not one per row. To find a key, jump to the largest entry at or below it, then scan that block. It's small, but a single-row lookup pays for the scan.
- **Secondary index.** Any index other than the primary one. In InnoDB it maps the indexed column to the primary key, so a lookup takes two steps: find the key, then fetch the row from the clustered index.
- **Covering index.** Holds every column a query needs, so the second step is skipped.

## Secondary vs covering lookup

```mermaid
flowchart LR
  Q["WHERE name = 'Bob'"] --> S["index on (name)"]
  S -->|primary key| C[clustered index]
  C --> R[full row]
  Q --> V["index on (name, age)"]
  V -->|age is already here| A[answer]
```

With an index on `(name, age)`, `SELECT age FROM people WHERE name = 'Bob'` never touches the table. With an index on `name` alone, it needs the extra hop.

> [!important]
> Index the columns your queries filter, join and sort on. Each index speeds those reads and slows every write a little.

How InnoDB locks index records is on [[Locking]]. The tree most indexes use is on [[B+ Trees]].

## Sources

- [MySQL: clustered and secondary indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)
