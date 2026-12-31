---
title: SQL Triggers
tags: [databases]
date: 2026-10-26
description: A function the database runs on INSERT, UPDATE, or DELETE, with NEW, OLD, and row or statement grain.
aliases: [trigger]
---

A SQL trigger is a function the database runs by itself when a table or view gets an `INSERT`, `UPDATE` or `DELETE`. It is useful for rules too awkward for a `CHECK` constraint, and for audit logs that application code might forget to write. The examples here use PostgreSQL and PL/pgSQL ([[Stored Procedures]] covers functions in general).

## An audit log example

```sql
CREATE TABLE accounts (id int PRIMARY KEY, balance int);
CREATE TABLE audit (op text, id int, old_balance int, new_balance int);

CREATE FUNCTION log_change() RETURNS trigger AS $$
BEGIN
  INSERT INTO audit VALUES (TG_OP, COALESCE(NEW.id, OLD.id), OLD.balance, NEW.balance);
  RETURN NULL;  -- ignored for AFTER triggers
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER accounts_audit
AFTER INSERT OR UPDATE OR DELETE ON accounts
FOR EACH ROW EXECUTE FUNCTION log_change();
```

After inserting account 1 with balance 100, updating it to 70, then deleting it, the `audit` table holds:

| op | id | old_balance | new_balance |
|---|---|---|---|
| INSERT | 1 | NULL | 100 |
| UPDATE | 1 | 100 | 70 |
| DELETE | 1 | 70 | NULL |

## What the function can see

- `NEW` is the new row, for inserts and updates. It is null on delete.
- `OLD` is the old row, for updates and deletes. It is null on insert.
- `TG_OP` names the operation, and `TG_TABLE_NAME` names the table.

## Row vs statement

`FOR EACH ROW` runs once per changed row. `FOR EACH STATEMENT` runs once per statement, even if it changes no rows. `INSTEAD OF` triggers replace the operation on a view, and they are row-level only. A `WHEN` clause limits which rows fire the trigger.

## What the return value does

Only `BEFORE` row triggers (and `INSTEAD OF` triggers on views) use the return value.

| Trigger | Return NULL | Return a row |
|---|---|---|
| BEFORE INSERT | the row is skipped | that row is inserted |
| BEFORE UPDATE | the row is skipped | that row becomes the new row |
| BEFORE DELETE | the row is skipped | the delete goes ahead (return `OLD`) |
| INSTEAD OF (views) | the row counts as not changed | the row counts as changed |
| AFTER row, or any statement trigger | ignored | ignored |

## Stopping a change

`RAISE NOTICE` only prints a message. To block a change, use `RAISE EXCEPTION`, which aborts the statement and its transaction:

```sql
CREATE FUNCTION no_negative() RETURNS trigger AS $$
BEGIN
  IF NEW.balance < 0 THEN
    RAISE EXCEPTION 'balance cannot be negative: %', NEW.balance;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER accounts_no_negative
BEFORE INSERT OR UPDATE ON accounts
FOR EACH ROW EXECUTE FUNCTION no_negative();
```

Now `INSERT INTO accounts VALUES (2, -5)` fails with `balance cannot be negative: -5`, and no row is written.

> [!important]
> Returning NULL from a statement-level or AFTER trigger does not stop anything. Raise an exception instead.

## Sources

- [PostgreSQL: Overview of trigger behavior](https://www.postgresql.org/docs/current/trigger-definition.html)
- [PostgreSQL: Trigger functions in PL/pgSQL](https://www.postgresql.org/docs/current/plpgsql-trigger.html)
