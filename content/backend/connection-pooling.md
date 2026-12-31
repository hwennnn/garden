---
title: Connection Pooling
tags: [backend]
date: 2026-10-26
description: PgBouncer reuses PostgreSQL server connections in session, transaction or statement mode, and transaction mode drops session state.
---

A connection pool keeps database connections open and lends them out, because opening a new PostgreSQL connection costs far more than running a short query. PgBouncer is a common pool for PostgreSQL. Your app connects to PgBouncer as if it were the database, and PgBouncer hands the work to a server connection it already has open.

The big choice is how long a client keeps a server connection. That is the **pooling mode**.

```mermaid
flowchart LR
  A1[app client] --> P[PgBouncer]
  A2[app client] --> P
  A3[app client] --> P
  P --> S1[(server conn)]
  P --> S2[(server conn)]
```

## Three modes

| Mode | Client keeps the server connection for | Trade-off |
|---|---|---|
| Session (default) | The whole time it is connected | Safest, least sharing |
| Transaction | One transaction | Much more sharing, loses session state |
| Statement | One query | Most sharing, no multi-statement transactions |

In **session** mode, anything you set on the connection is still there for your next query, because it is the same server connection.

In **transaction** mode, your next transaction may run on a different server connection. In **statement** mode, the connection goes back after every query, so a transaction with two statements is not allowed.

PgBouncer itself is light: about 2 kB of memory per connection by default, because it does not need to hold whole packets at once.

## What breaks in transaction mode

Transaction mode breaks some things the client expects, on purpose. It is safe if your app avoids them. These do **not** carry over to the next transaction:

- `SET` and `RESET`
- `LISTEN`
- cursors declared `WITH HOLD`
- prepared statements made with SQL `PREPARE`
- temporary tables that live across transactions
- session-level advisory locks
- `LOAD` of a shared library

Some settings do survive, because PgBouncer tracks them: `client_encoding`, `DateStyle`, `IntervalStyle`, `TimeZone`, `standard_conforming_strings` and `application_name`. Protocol-level prepared statements (the kind your driver makes) can also work if you turn that tracking on with `max_prepared_statements` above zero.

> [!important]
> In transaction mode, give the connection back as soon as the transaction ends. Holding it while your app does other work turns the pool back into session mode and runs it out of connections.

## Running it

PgBouncer can point at more than one database host, and you can reload many settings without dropping clients. Each server connection is still a real PostgreSQL connection, with a limit on how many and how long they live.

Two numbers tell you if the pool is healthy: server connections in use, and clients waiting for one. You can see both in PgBouncer's admin console with `SHOW POOLS`.

## Client-side pool defaults

Application drivers keep their own in-process pools in front of PostgreSQL or PgBouncer. Check the defaults before shipping: in Go's `database/sql`, `SetMaxOpenConns(0)` means **unlimited** open connections by default ([Go managing connections](https://go.dev/doc/database/manage-connections), [Go production mistakes](https://x.com/0xlelouch_/status/2087542843212439846)). During a traffic burst, an unbounded client pool can exhaust PostgreSQL's `max_connections` across replicas. Set explicit `SetMaxOpenConns`, `SetMaxIdleConns`, and `SetConnMaxLifetime` budgets per instance.

This pool is only for database connections. HTTP and RPC channels have their own reuse rules, see [[gRPC]].

For a production example of poolers in front of many read replicas, see [[scaling-postgres-with-read-replicas|Scaling Postgres with Read Replicas]].

## Sources

- [Managing connections (Go database/sql)](https://go.dev/doc/database/manage-connections)
- [Top 10 Go production mistakes](https://x.com/0xlelouch_/status/2087542843212439846)
- [PgBouncer usage](https://www.pgbouncer.org/usage.html)
- [PgBouncer features](https://www.pgbouncer.org/features.html)
