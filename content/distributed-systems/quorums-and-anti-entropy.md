---
title: Quorums and Anti-Entropy
description: What R + W > N overlap guarantees and what it does not, and how Merkle trees, read repair, and hinted handoff repair divergent replicas.
tags: [distributed-systems]
date: 2026-10-26
---

A **quorum** is the number of replicas an operation must hear from. With N = 5 replicas, if every write waits for W = 3 and every read asks R = 3, any read set and any write set share at least one replica, because R + W > N (3 + 3 > 5).

That shared replica is why a read can find the latest write. But overlap alone is weaker than it sounds.

## What overlap gives

Here a write of `x = 9` reaches A, B and C. A later read asks C, D and E:

```mermaid
flowchart LR
  W[write x=9] --> A & B & C
  R[read] --> C & D & E
```

C is in both sets, so the read sees at least one copy of the new value. The read still has to decide which value wins. D and E reply with the old value, so the system needs version numbers (or timestamps) to pick `9`.

## What overlap doesn't give

Overlap alone doesn't make reads [[cap-and-linearizability|linearizable]]. Suppose a write is still in progress and has so far reached only C. One read that includes C sees the new value. A second read that asks A, B and D still sees the old one, even though it started later. Stale replicas, two coordinators writing at once, and weak "which value wins" rules all cause this. A quorum system also needs rules for versions, repair, and fencing.

## Anti-entropy

**Anti-entropy** means comparing replicas in the background and fixing the ones that drifted.

- **Merkle trees** hash key ranges into a tree. Two replicas compare the top hashes and only walk down into ranges that differ, instead of sending every key.
- **Read repair** fixes stale copies that a read happens to notice.
- **Hinted handoff** lets another node hold a write for an owner that is down, then deliver it once the owner is back.

When nodes join or leave, key ranges move between owners, so membership changes need controlled data movement ([[partitioning|Partitioning]]).

> [!important]
> R + W > N proves a read and a write share a replica. It doesn't say which value wins or that the read is current.

Related: [[replication|Replication]], [[failure-detection-and-gossip|Failure Detection and Gossip]].

## Sources

- [Amazon's Dynamo](https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html)
- [Database Internals (O'Reilly)](https://www.oreilly.com/library/view/database-internals/9781492040330/)
