---
title: CAP and Linearizability
description: What CAP actually constrains during a partition, and what a replicated log must do before a read is linearizable.
tags: [distributed-systems]
date: 2026-10-26
---

**Linearizability** means the system acts like a single copy of the data. Each operation appears to happen at one instant between its call and its return, so if A finishes before B starts, B sees A's effect.

**Availability**, in the CAP sense, means every request that reaches a working node gets a non-error response. The **CAP theorem** says that during a network partition a system can't guarantee both.

## CAP, stated precisely

CAP only limits what happens during a partition. If both cut-off sides must keep answering every request, they can't also act like one linearizable copy. So it's not a general "pick two of three". When there's no partition, you still trade latency, consistency and cost, but CAP says nothing about that.

An example: a shop's region gets cut off from the database majority. It rejects new inventory reservations rather than risk overselling. Browse pages keep showing cached prices, but only while the cache is within its freshness limit.

## Linearizable reads on a replicated log

A **replicated log** orders commands across nodes. In a [[raft|Raft]]-style protocol, a **term** is a numbered leadership epoch and the **commit index** is the highest log position known to be committed. A leader cannot just read its local state, because it may have been deposed without knowing.

```mermaid
sequenceDiagram
  participant L as leader (term 8)
  participant M as majority
  L->>M: replicate a term-8 entry (no-op)
  M-->>L: committed
  Note over L: read R arrives, readIndex = commit index 42
  L->>M: heartbeat
  M-->>L: acks, no higher term seen
  L->>L: wait until applied through 42
  L-->>L: serve R from local state
```

The steps, known as **ReadIndex**:

1. A new leader first commits a blank entry from its own term, so it knows what is committed.
2. When a read arrives, the leader saves its current commit index as the read index.
3. It sends a round of heartbeats and waits for a majority to answer. Now it knows no newer leader existed when it sent them.
4. It waits until its state machine has applied up to the read index, then serves the read.

If the heartbeats time out or reveal a higher term, the read fails. It never returns a stale answer.

## Quorum is not a consistency model

Many protocols need read and write quorums to overlap, but overlap alone doesn't make reads fresh. The guarantee also depends on the commit rule, the read rule, how leaders and membership change, how many failures are tolerated, and what happens during a partition. **Consensus** picks one order of operations; plain copying doesn't. Consensus helps elect a leader, but it doesn't remove the CAP trade-off or promise zero downtime.

| Claim | What it actually needs |
|---|---|
| "We use quorums" | Commit rule, read rule, membership, terms |
| "Reads are fresh" | Leadership confirmation plus applied index |
| "Highly available" | Which requests succeed, within what latency, during a partition |

> [!important]
> "Uses quorum" is a mechanism, not a guarantee. State the guarantee and the rules that produce it.

## Sources

- [Raft paper](https://raft.github.io/raft.pdf)
- [Ongaro's Raft dissertation, section 6.4](https://web.stanford.edu/~ouster/cgi-bin/papers/OngaroPhD.pdf)
- [Jepsen consistency models](https://jepsen.io/consistency)
