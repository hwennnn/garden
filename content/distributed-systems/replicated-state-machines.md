---
title: Replicated State Machines
description: How a Raft-backed key-value service deduplicates client retries, and how a sharded version moves ownership between groups without losing or repeating writes.
tags: [distributed-systems]
date: 2026-10-26
---

A **replicated state machine** applies the same commands in the same order on every replica, so they all reach the same state. [[raft|Raft]] supplies the order. The service on top still has to handle retries and, once sharded, ownership changes.

## Deduplicating retries

A client can retry across a leader change, and the new leader may not know whether the old one replied. With one call in flight per client, each command carries a client ID and a sequence number. The state machine stores each client's latest sequence and result:

- An equal sequence returns the stored result instead of applying the command again.
- An older sequence is obsolete.
- A protocol that allows several concurrent calls per client must keep results by full request identity instead.

The server must check that the entry applied at the expected log index is really this client's command. Leadership can change while it waits, and a different command can land at that index.

Snapshots must include the deduplication table, not just the data. Otherwise a restored replica forgets which requests it already ran and can repeat one.

## Moving shards

A **shard** is a subset of keys owned by one replica group. A shard controller publishes numbered configurations as groups join or leave.

```text
config 12 client cache maps shard 4 to G1
config 13 controller assigns shard 4 to G2
client sends request to G1 with stale routing
G1 no longer serves shard 4: ErrWrongGroup
client refreshes config and picks G2
G2 serves only after keys and dedup state arrive
```

Each group decides whether to serve a shard from its own ordered configuration, applied through its Raft log. Migration moves both the keys and the deduplication records. Skipping configurations, deleting the source too early, or moving keys without dedup state can lose or duplicate effects.

In a real system you can also pass the configuration number to storage as a [[leases-and-fencing|fencing token]], so a paused old owner still on config 12 is rejected once 13 is current.

> [!important]
> Consensus orders commands. It doesn't make a side effect in an outside system happen once, so those calls still need their own deduplication.

Related: [[partitioning|Partitioning]], [[idempotency|Idempotency]], [[cap-and-linearizability|CAP and Linearizability]].

## Sources

- [In Search of an Understandable Consensus Algorithm (Raft)](https://raft.github.io/raft.pdf)
- [MIT 6.824 Distributed Systems, Spring 2020](http://nil.csail.mit.edu/6.824/2020/)
