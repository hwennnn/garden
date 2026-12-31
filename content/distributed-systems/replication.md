---
title: Replication
description: Keeping copies of data on several machines, and the lag, read-after-write, and conflict rules that come with it.
tags: [distributed-systems]
date: 2026-10-26
---

**Replication** means keeping copies of the same data on several machines. If one machine dies, another still has the data, and reads can be spread across the copies.

The most common setup is **leader-follower**. One leader accepts all writes and puts them in order. Followers apply the same writes in the same order. The big design question is when the leader tells the client "done": after some followers have the write, or right away.

```mermaid
flowchart LR
  Client -->|write| Leader
  Leader -->|sync: wait for it| F1[follower 1]
  Leader -.->|async: catches up later| F2[follower 2]
  Client -->|read| F2
```

## Synchronous vs asynchronous

- **Synchronous**: the leader waits until the chosen followers have the write before replying. A confirmed write survives if the leader dies. Writes are slower, and they stall if a synchronous follower is down.
- **Asynchronous**: the leader replies first and followers catch up later. Writes are fast, but if the leader crashes before followers catch up, a write the client saw as "done" can be lost.

## Replication lag

**Replication lag** is how far a follower is behind the leader. Say you rename a document and the page reloads from a lagging follower. You see the old name, as if your edit never happened.

## Reading your own writes

**Read-after-write consistency** means a user always sees their own changes. One way to get it:

1. The write returns a token holding the leader's log position, say position 1042.
2. Later reads send that token along.
3. A follower answers only once it has applied up to 1042. Otherwise the read waits or goes to a fresher copy.

The cost is some waiting or a longer trip. It also only works while the client keeps the token.

## Writes in more than one place

Multi-leader and leaderless designs accept writes on several machines. Two people can then edit the same record at the same time, leaving two versions. The system needs a rule: reject one, merge them, or pick a winner.

"Latest timestamp wins" is the simple rule, but it silently drops a valid write when clocks drift. A **quorum** helps reads find recent data. With n replicas, a write waits for w of them and a read asks r of them. If w + r > n, the two groups overlap, so at least one replica in the read has the latest write. For example, n = 3, w = 2, r = 2.

Even then, reads can be stale in edge cases, such as a write that races with a read or a failed replica restored from an old copy. See [[cap-and-linearizability|CAP and Linearizability]].

| Choice | Good for | Cost | How to test it |
|---|---|---|---|
| Synchronous follower | Can't afford to lose writes | Slower writes, stalls if follower is down | Delay the follower before it acks |
| Asynchronous follower | Fast writes, many read copies | Lag, possible loss on failover | Kill the leader right after it acks |
| Multiple writers | Writes from far-apart sites | Detecting and fixing conflicts | Edit one record from two cut-off regions |

> [!important]
> More copies make data harder to lose, but they don't make reads fresh. Durability (surviving crashes) and consistency (what reads may return) are separate promises.

Related: [[partitioning|Partitioning]], [[raft|Raft]], [[isolation-levels|Isolation Levels]], [[scaling-postgres-with-read-replicas|Scaling Postgres with Read Replicas]], [[upgrading-a-database-fleet|Upgrading a Database Fleet]].

## Sources

- [Designing Data-Intensive Applications](https://dataintensive.net/)
- [Jepsen consistency models](https://jepsen.io/consistency)
