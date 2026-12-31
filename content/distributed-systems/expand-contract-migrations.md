---
title: Expand-Contract Migrations
description: Changing a stored representation in phases so old and new code can run side by side until the old form is gone.
tags: [distributed-systems]
date: 2026-10-26
---

An **expand-contract migration** changes how data is stored in small, safe steps, so old and new versions of your code can run at the same time. You add the new form first, move everything over, and remove the old form last.

Why bother? During a rolling deploy, old and new binaries serve traffic together. If you remove the old form while old code still reads it, that code breaks.

```mermaid
flowchart LR
  E[Expand: accept both forms] --> B[Backfill old rows]
  B --> V[Verify]
  V --> C[Contract: drop old form]
```

## Worked example: renaming a status

Say you want to rename the task status `QUEUED` to `READY`.

1. **Expand.** Readers accept both `READY` and `QUEUED`. Writers write only `READY`.
2. **Backfill.** Rewrite old `QUEUED` rows in small ranges.
3. **Verify.** Compare row counts and check reads against both forms.
4. **Contract.** Stop accepting `QUEUED`, but only once no old binaries and no old rows remain.

## Making each step safe

- Give the backfill a saved cursor, so a crash resumes where it stopped instead of starting over.
- Roll out new code to a small canary first, with automatic stop conditions.

Rollback has a catch. If new code already wrote rows that old code can't read, rolling back breaks those readers. In that case, keep readers that understand both forms and finish or reconcile the backfill instead.

> [!important]
> Contract last. Removing the old form is the only step you can't easily undo.

Related: [[distributed-systems-gotchas|Distributed Systems Gotchas]], [[online-data-migrations|Online Data Migrations]].
