---
title: Sharding MySQL with Vitess
description: How a sharding layer in front of MySQL lets tables move to shards gradually, and how application queries must carry the shard key.
tags: [databases, scaling, sharding]
date: 2026-12-27
---

**Vitess** is an open-source system that sits in front of MySQL and splits data across many MySQL servers while still speaking SQL. Applications connect to Vitess instead of individual databases, so sharding logic lives in one layer.

Think of a hotel front desk. Guests ask the desk for their room, without knowing which building it is in. If the hotel adds a building, only the desk learns the new map.

## The pieces

| Term | Meaning |
|---|---|
| Shard | A subset of the data, made of one writer MySQL and its replicas |
| Keyspace | A logical database whose tables live on one or more shards |
| VSchema | The description of how keyspaces and shards are organized, used for routing |
| VTGate | The proxy that plans queries, routes them to shards, and coordinates transactions |
| VTTablet | A process next to each MySQL server that handles connection pooling and more |

The query path is app, then VTGate, then VTTablet, then MySQL ([Horizontally scaling the Rails backend of Shop app with Vitess](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

```mermaid
flowchart LR
  App[Application] --> Gate[VTGate: plan and route]
  Gate --> T1[VTTablet + MySQL shard 1]
  Gate --> T2[VTTablet + MySQL shard 2]
  Gate --> T3[VTTablet + MySQL shard 3]
  Gate -. lookup .-> VS[VSchema]
```

## Why Slack moved to Vitess

Slack started with MySQL sharded by workspace: all data for one workspace lived on one shard. Large customers pushed single shards to the biggest hardware, created hot spots while most of the fleet sat underused, and an outage on one shard hit every customer on it ([Scaling datastores at Slack with Vitess](https://slack.engineering/scaling-datastores-at-slack-with-vitess/)).

Slack wanted to shard messages by channel ID, so one large customer's messages spread across shards. Building that into the application would have tied application logic even closer to storage. Vitess kept MySQL as the storage engine, handled sharding outside the application, and automated failovers and backups ([Slack Engineering](https://slack.engineering/scaling-datastores-at-slack-with-vitess/)).

## Moving workloads gradually

Slack proved Vitess with one small feature, an RSS feed in a channel. It backfilled existing tables while the application wrote to both old and new stores, and compared reads from both ([Slack Engineering](https://slack.engineering/scaling-datastores-at-slack-with-vitess/)).

Tables could move one at a time, and by 2020 Vitess served 99% of Slack's query load. Slack groups data into keyspaces that each scale roughly with users, teams, and channels, rather than sharding only by team. In March 2020, query rates rose 50% in one week, and Slack split one of its busiest keyspaces with Vitess ([Slack Engineering](https://slack.engineering/scaling-datastores-at-slack-with-vitess/)).

## Where the shard key shows up in application code

Shopify's Shop app backend, a Rails application on MySQL, saw schema migrations on large tables take weeks before sharding ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

Most tables belonged to a user, so `user_id` became the shard key. Many tables only had an `account_id`, so the team added `user_id` columns and backfilled billions of rows, and noted this takes longer than expected ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

A query that leaves out the shard key still works, but VTGate must send it to every shard:

```sql
-- scatter: sent to all shards
SELECT * FROM orders WHERE id = ?;
-- routed: sent to the one shard for this user
SELECT * FROM orders WHERE user_id = ? AND id = ?;
```

The team built **query verifiers** in the application that flagged:

- queries on sharded tables missing the shard key,
- transactions whose writes touched more than one database,
- transactions or bulk writes that touched more than one shard,
- queries joining tables from different keyspaces.

Verifiers ran in development and tests, then in a parallel CI pipeline backed by Vitess, then in production as log-only with weekly reports. Temporary Rails patches passed the shard key into association queries that lacked it ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

Some operations change meaning when sharded. `UPDATE table SET user_id = ? WHERE id = ?` would move a row to another shard, so it became two steps: insert the new row on the destination shard, then delete the old one ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

## IDs and uniqueness across shards

Auto-increment IDs are only unique within one MySQL server. Vitess **sequences** hand out IDs that are unique across shards, backed by a table in an unsharded keyspace. Each VTTablet reserves a block of IDs (1,000 in Shop's production) ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

A unique index on one shard can't stop a duplicate on another shard. **Lookup vindexes** are tables Vitess maintains that map a column value to its shard, which enforces uniqueness across shards and routes lookups that lack the shard key. They make writes slower, so Shop used them only where needed ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

## The migration phases

1. **Put Vitess in front.** Add VTTablet next to each MySQL and route through VTGate, with no data moved. A switcher moved traffic over gradually, starting with background jobs that retry on errors.
2. **Split keyspaces.** Use MoveTables to separate user data, global data, and rarely written configuration tables. Verify with VDiff, which compares source and target data.
3. **Shard the users keyspace.** Add sequences and lookup vindexes, create new shards, and run Reshard, which took about a week. Switch replica reads first, wait a few hours, then switch primary reads and writes.

After switching writes, reverse replication back to the old shard hit a duplicate key error. A quick update, insert, and delete broke when the rows landed on different shards, because changes from different shards can arrive out of order. The new shards were healthy, so the reshard was completed ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

Afterward, schema migrations took hours instead of weeks, at the cost of more concepts for developers ([Shopify Engineering](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)).

> [!important]
> Once data is sharded, a query without the shard key becomes a query to every shard. Find those queries before you shard, not after.

Related: [[production-scaling-case-studies|Production Scaling Case Studies]], [[logical-then-physical-sharding|Logical Then Physical Sharding]], [[partitioning|Partitioning]].

## Sources

- [Scaling datastores at Slack with Vitess (Slack Engineering)](https://slack.engineering/scaling-datastores-at-slack-with-vitess/)
- [Horizontally scaling the Rails backend of Shop app with Vitess (Shopify Engineering)](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)
