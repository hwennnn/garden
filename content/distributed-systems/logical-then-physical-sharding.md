---
title: Logical Then Physical Sharding
description: How to split a large table into shards in software first, prove the application works, and only then move the data onto separate database machines.
tags: [databases, scaling, sharding]
date: 2026-12-27
---

**Logical sharding** means the application and its queries treat a table as split into shards, even though all the data still sits on one database machine. **Physical sharding** is the later step that actually copies the data onto several machines. Doing the logical step first lets you find and fix application bugs while rollback is a simple config change.

Think of sorting mail. First you put colored stickers on every letter by district, and the mail carriers start sorting by sticker while all letters are still in one room. Only once the stickers and the sorting rules work do you move each district's letters to its own building.

Figma used this order to horizontally shard PostgreSQL. Its database stack had grown almost 100x since 2020, and some tables held several terabytes and billions of rows ([How Figma's databases team lived to tell the scale](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

## The steps before sharding

Figma did not start with sharding. It first moved to a bigger instance, added read replicas, and added PgBouncer for connection pooling ([The growing pains of database architecture](https://www.figma.com/blog/how-figma-scaled-to-multiple-databases/)). Then came **vertical partitioning**: moving groups of related tables, such as "Figma files" or "Organizations", onto their own databases. By the end of 2022 Figma had caching, read replicas, and a dozen vertically partitioned databases ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

Vertical partitioning stops helping when one table is too big, because the smallest unit it can move is a whole table. Figma's highest-write tables were growing toward the maximum IOPS (disk operations per second) of Amazon RDS, and very large tables caused reliability problems during vacuums ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

To move tables without downtime, Figma copied them to the new database with logical replication, briefly paused writes, waited until both databases matched, and rerouted traffic. It split the PgBouncer layer before the data, so a wrongly routed client was caught while both poolers still pointed at the same database, and reverse replication allowed undo. Each move saw about 30 seconds of partial availability impact ([Figma](https://www.figma.com/blog/how-figma-scaled-to-multiple-databases/)).

## Choosing shard keys

A **shard key** is the column whose value decides which shard a row lives on. Figma found no single key that fit every table, so it picked a handful, such as UserID, FileID, or OrgID. Tables that share a shard key and a physical layout form a **colocation** (a "colo"). Inside one colo, joins and transactions still work as long as they stay within one shard key value ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

Many of those keys were auto-incrementing or timestamp-prefixed IDs, which would pile new rows onto one shard. Figma routed by a hash of the shard key instead. The cost is that range scans on the shard key spread across shards, which was rare in its code ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)). See [[partitioning|Partitioning]].

## Logical sharding with views

Figma built **DBProxy**, a Go service between the application and PgBouncer that parses each SQL query, finds its logical shard, maps that to a physical database, and rewrites the query. A query without a shard key becomes a **scatter-gather**: it goes to every shard, and the results are combined. Too many scatter-gathers remove the benefit of sharding, because each one loads every database ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

To represent logical shards without moving data, Figma created PostgreSQL **views**. A view is a saved query that behaves like a table. Each view returns only the rows of one logical shard:

```sql
CREATE VIEW table_shard1 AS
  SELECT * FROM table
  WHERE hash(shard_key) >= min_shard_range
    AND hash(shard_key) < max_shard_range;
```

```mermaid
flowchart TD
  A[1: Pick shard keys and colos] --> B[2: Make app queries shard-safe]
  B --> C[3: Logical sharding: views on one database]
  C --> D{Bugs found?}
  D -->|yes| E[Roll back with a config change]
  E --> C
  D -->|no| F[4: Physical sharding: copy data to N databases]
  F --> G[5: Route reads and writes to the new shards]
```

Each view is reached through its own connection pooler, and those poolers still point at the unsharded database. Sharded reads and writes were rolled out gradually with feature flags, and rollback took seconds by routing traffic back to the main table. Load tests showed views added under 10% overhead in the worst cases ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

## What breaks if the order is reversed

If you move data to separate machines before the application is ready, every query missing a shard key, every cross-shard transaction, and every unsupported join fails in production at once. Rolling back then needs careful coordination to keep data consistent, while rolling back logical sharding is a configuration change ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

Sharding also removes guarantees a single database gives you:

- Foreign keys and globally unique indexes are no longer enforced across shards.
- Schema changes must be coordinated across all shards.
- A transaction across shards can succeed on some and fail on others, a partial commit failure.

Figma chose not to support atomic cross-shard transactions at first, and kept the ability to roll back to unsharded Postgres ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

## The physical step

The physical failover goes from one database to N. It had to handle the case where the operation succeeds on only some databases. Figma shipped its first horizontally sharded table in September 2023, with ten seconds of partial availability on primaries and no availability impact on replicas ([Figma](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)).

## Checks before moving on

- Does every common query include the shard key? Figma used shadow planning on live traffic and supported the most common 90% of queries.
- Is data spread evenly across shards?
- Can you roll back the logical step in seconds?
- Do views change query plans or latency for real queries?

> [!important]
> Separate "make the application behave as if sharded" from "move the data". The first is cheap to undo; the second is not.

Related: [[production-scaling-case-studies|Production Scaling Case Studies]], [[sharding-mysql-with-vitess|Sharding MySQL with Vitess]], [[online-data-migrations|Online Data Migrations]].

## Sources

- [How Figma's databases team lived to tell the scale (Figma)](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)
- [The growing pains of database architecture (Figma)](https://www.figma.com/blog/how-figma-scaled-to-multiple-databases/)
