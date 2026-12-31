---
title: Production Scaling Case Studies
description: Ten public engineering stories about databases, search, migrations, and event pipelines at scale, grouped by the problem each one solves and how to read them.
tags: [distributed-systems, databases, scaling]
date: 2026-12-27
---

A production scaling case study is a public write-up of how a large service ran out of room on one resource and what its engineers changed. These stories are useful because they show the order of steps, the checks between steps, and the costs that came after. They are less useful as recipes: a design that saved a service with billions of rows can be the wrong move for a small database.

The ten stories fall into five groups, in roughly the order a growing service meets these problems.

```mermaid
flowchart TD
  Start[One database gets busy] --> Reads[Scale reads first]
  Reads --> Split[Split the data]
  Split --> Hot[Protect hot spots and search]
  Hot --> Change[Change data and versions safely]
  Reads --> Global[Serve global users]
```

## Scale reads before splitting writes

Most services hit read load before write load. The first moves are usually copies of the database for reads, caches, and fewer expensive queries.

- [[scaling-postgres-with-read-replicas|Scaling Postgres with Read Replicas]]: what nearly 50 read replicas take off one primary database, and which queries can still overload it.

## Split the data

When one machine can't hold the writes or the data, the data gets split across machines. The order of steps matters more than the final layout.

- [[logical-then-physical-sharding|Logical Then Physical Sharding]]: splitting data into shards in software first, while it still lives on one machine, then moving it onto separate machines.
- [[sharding-mysql-with-vitess|Sharding MySQL with Vitess]]: putting a sharding layer in front of MySQL so each table can move on its own schedule, and where the shard key shows up in application code.

## Protect hot spots and search

Averages can look healthy while one busy key or one busy server overloads. Search indexes have their own limits and need their own plan.

- [[hot-partitions-and-request-coalescing|Hot Partitions and Request Coalescing]]: why one busy chat channel can slow a whole database, and how a service in front of the database merges duplicate reads.
- [[scaling-message-search|Scaling Message Search]]: following a message from the moment it is written to the moment it can be found by search.

## Change data and versions safely

Moving data to a new table or upgrading a database version has to happen while the service keeps running.

- [[online-data-migrations|Online Data Migrations]]: dual writes, backfills, and read cutovers, with what to check before each next step.
- [[upgrading-a-database-fleet|Upgrading a Database Fleet]]: turning a major database upgrade into a repeatable, reversible procedure across many clusters.

## Move events and serve global users

Event pipelines and global storage have their own scaling choices: how to split streams, and how much stale data a cache may serve.

- [[event-delivery-pipelines|Event Delivery Pipelines]]: why different event types get separate streams, and how one busy stream scales on its own.
- [[global-storage-and-caching|Global Storage and Caching]]: where a cache saves a trip to another region, and how stale the cached data can get.

## How to read a case study

After each story, write four lines:

1. What ran out first (CPU, disk writes, connections, one hot key)?
2. How did the team measure it?
3. What did they change, and in what order?
4. What got harder afterward?

Then pick a system you run and name the number that would make you take the same step. Without that number, it's easy to copy sharding or dozens of replicas into a system whose traffic never needed them.

## Sources

- [Scaling PostgreSQL to power 800 million ChatGPT users (OpenAI)](https://openai.com/index/scaling-postgresql/)
- [How Figma's databases team lived to tell the scale (Figma)](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)
- [Scaling datastores at Slack with Vitess (Slack Engineering)](https://slack.engineering/scaling-datastores-at-slack-with-vitess/)
- [Horizontally scaling the Rails backend of Shop app with Vitess (Shopify Engineering)](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess)
- [How Discord stores trillions of messages (Discord)](https://discord.com/blog/how-discord-stores-trillions-of-messages)
- [How Discord indexes trillions of messages (Discord)](https://discord.com/blog/how-discord-indexes-trillions-of-messages)
- [Online migrations at scale (Stripe)](https://stripe.com/blog/online-migrations)
- [Spotify's event delivery: the road to the cloud, part II (Spotify Engineering)](https://engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii)
- [Upgrading GitHub.com to MySQL 8.0 (GitHub Blog)](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)
- [Rapidly scaling online storage to serve over 1 billion ChatGPT users, part II (OpenAI)](https://openai.com/index/scaling-storage-one-billion-users-part-two/)
