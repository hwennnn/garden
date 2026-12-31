---
title: Partitioning
description: Splitting a dataset across owners by hash or range, and handling the skew, hotspots, and secondary indexes that follow.
tags: [distributed-systems]
date: 2026-10-26
---

**Partitioning** (also called sharding) splits a dataset across owners. A **partition key** picks the owner of each record. Picking the key decides two things: which queries can be answered by one machine, and where traffic piles up.

```mermaid
flowchart TD
  Req[request with key] --> Router{router: hash or range of the key}
  Router --> P1[partition 1]
  Router --> P2[partition 2]
  Router --> P3[partition 3]
```

## Hash vs range

**Hash partitioning** spreads keys by a hash of the key. Hashing a seller ID spreads ordinary sellers evenly and keeps each seller's dashboard on one partition. It does not spread one very popular seller across partitions.

**Range partitioning** assigns contiguous key intervals. Partitioning orders by date makes archival scans easy, but every write for today hits the newest range.

A **composite key** mixes the two. Only the first part is hashed to pick the partition, and the rest keeps rows sorted inside it. With `(user_id, timestamp)`, each user's rows land on one partition, ordered by time, so "this user's posts this week" is one range scan.

## Skew and hotspots

**Skew** is uneven load or data across partitions. A **hotspot** is a partition or key whose traffic exceeds its capacity.

Hashing can't help when a single key is hot, because one key always hashes to one place. One fix is to add a random two-digit number to that key. Its writes now spread over 100 keys on different partitions. The price is on reads: they must fetch all 100 keys and combine them, so only do this for the few keys that need it.

**Routing** maps a request to its current owner, and **rebalancing** moves ownership as nodes or load change. A stale routing cache during a rebalance sends requests to the wrong owner.

## Secondary indexes

A secondary index serves a query whose key differs from the partition key, such as "all red cars" when cars are partitioned by ID. There are two ways to split it:

- **Local index.** Each partition indexes only its own rows. Writes stay on one partition, but a query must ask every partition and merge the answers.
- **Global index.** The index itself is partitioned by the indexed value, so a query reads one index partition. A single write may now touch several partitions, so updates are often asynchronous.

A global index that updates asynchronously can fall behind, so track how far it lags and keep a way to rebuild it.

| Choice | Best fit | Cost | Worst case to test |
|---|---|---|---|
| Hash key | Even point access | No natural ranges | Replay a celebrity-key workload |
| Range key | Ordered scans, locality | Sequential-write hotspots | Drive all writes at the newest range |
| Composite key | Locality plus controlled spreading | More routing logic | Lose the routing cache during rebalance |
| Global index | Cross-partition lookup | Lag, fan-out, or coordinated updates | Pause index updates and test repair |

> [!important]
> Choose the key from the workload's hottest access pattern, then test the worst key you can imagine, not the average one.

Related: [[replication|Replication]], [[high-qps|High QPS]], [[logical-then-physical-sharding|Logical Then Physical Sharding]], [[sharding-mysql-with-vitess|Sharding MySQL with Vitess]], [[hot-partitions-and-request-coalescing|Hot Partitions and Request Coalescing]].

## Sources

- [Designing Data-Intensive Applications](https://dataintensive.net/)
