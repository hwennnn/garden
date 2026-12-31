---
title: Hot Partitions and Request Coalescing
description: Why one busy chat channel can slow a whole database cluster, and how a data service that merges duplicate reads protects the database.
tags: [databases, scaling, distributed-systems]
date: 2026-12-27
---

A **hot partition** is one partition of a database that gets far more traffic than the others, enough to slow down that partition and often the machine that holds it. **Request coalescing** means that when many callers ask for the same data at the same moment, the system fetches it once and shares the answer.

Picture a notice board in a busy hallway. When a big announcement goes up, hundreds of people crowd in to read the same sheet. If one staff member reads it aloud once and everyone listens, the board itself sees one reader instead of hundreds.

Discord stores chat messages in a wide-column database, first Cassandra and later ScyllaDB, a Cassandra-compatible database written in C++. Messages are partitioned by channel plus a **bucket**, a fixed time window, so all messages for one channel in one bucket sit together and are replicated to three nodes ([How Discord stores trillions of messages](https://discord.com/blog/how-discord-stores-trillions-of-messages)).

## Why one channel can overload a partition

A small group of friends sends orders of magnitude fewer messages than a server with hundreds of thousands of people. In Cassandra, reads cost more than writes: a write is appended to a log and held in memory, while a read may check memory plus several on-disk files. Many concurrent reads on one channel and bucket create a hot partition ([Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages)).

The damage spread. The node holding the hot partition fell behind, and because reads and writes used quorum consistency, other queries on the nodes serving that partition also slowed down. By early 2022 the messages cluster had grown from 12 nodes in 2017 to 177 nodes, with unpredictable latency and frequent pages ([Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages)). See [[quorums-and-anti-entropy|Quorums and Anti-Entropy]].

Maintenance added to the trouble. The cluster fell behind on **compaction**, the merging of on-disk files that keeps reads fast, and operators moved nodes out of rotation and back to let them compact. Tuning the Java garbage collector was also a large source of on-call work ([Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages)).

## The layer between the app and the database

A new database alone would not remove hot partitions. Discord wrote **data services** in Rust that sit between its API and the database clusters. They expose roughly one gRPC endpoint per database query and hold no business logic ([Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages)). See [[grpc|gRPC]].

Coalescing works like this:

1. The first request for a row starts a worker task.
2. Later requests for the same row find that task and subscribe to it.
3. The worker queries the database once and returns the row to every subscriber.

```mermaid
flowchart LR
  U1[Reader 1] --> R{Route by channel ID}
  U2[Reader 2] --> R
  U3[Reader 3] --> R
  R --> DS[Data service instance: one in-flight read per row]
  DS -->|one query| DB[(ScyllaDB)]
  DB --> DS
  DS --> U1
  DS --> U2
  DS --> U3
```

Upstream, requests are routed to data service instances by consistent hashing on a routing key, which for messages is the channel ID. All requests for the same channel reach the same instance, so more of the duplicate reads can be merged ([Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages)).

Coalescing helps most when many users read the same thing at once, such as a large announcement. It cut traffic spikes to the database, but hot partitions still happened, just less often ([Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages)).

## The migration to ScyllaDB

1. Provision a new ScyllaDB cluster.
2. Dual-write new data to Cassandra and ScyllaDB.
3. Copy historical data. A Spark-based migrator was estimated at three months, so the team extended its own database library into a migrator that finished in days, at up to 3.2 million messages per second.
4. The copy stuck at 99.9999% because the last token ranges held huge numbers of tombstones (markers for deleted data). Compacting that range finished it.
5. Validate by sending a small share of reads to both databases and comparing.
6. Switch reads to ScyllaDB as the primary, in May 2022.

After the switch, the cluster went from 177 Cassandra nodes to 72 ScyllaDB nodes. The p99 for fetching historical messages went from 40–125 ms to 15 ms, and message inserts from 5–70 ms p99 to a steady 5 ms ([Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages)).

> [!important]
> Check the busiest key, not the average. A cluster can look fine overall while one partition drags down every node that serves it.

Related: [[production-scaling-case-studies|Production Scaling Case Studies]], [[partitioning|Partitioning]], [[scaling-message-search|Scaling Message Search]].

## Sources

- [How Discord stores trillions of messages (Discord)](https://discord.com/blog/how-discord-stores-trillions-of-messages)
