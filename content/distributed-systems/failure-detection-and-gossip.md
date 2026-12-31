---
title: Failure Detection and Gossip
description: Why a timeout only supports suspicion, how indirect probes and gossip spread evidence, and which timing model a protocol may assume.
tags: [distributed-systems]
date: 2026-10-26
---

A **failure detector** turns missing replies into suspicion, not proof that a node is dead.

In a **partial failure**, some parts work while others are slow, cut off, or stopped. From the outside, a slow message and a dead peer usually look the same.

## Timing models

| Model | Timing assumption | Consequence |
|---|---|---|
| Synchronous | Known bounds on processing and messages | A missed bound is strong evidence |
| Asynchronous | No usable upper bound | Delay and failure are indistinguishable |
| Eventually synchronous | Bounds hold after some unknown time | Safety always holds; progress waits for stability |

**Safety** says a forbidden outcome never happens. **Liveness** says a desired outcome eventually happens under stated conditions. During a partition, a system can stay safe by pausing progress. Wall clocks jump and disagree between machines, so logical clocks track order without claiming real time.

A protocol also assumes a **fault model**: nodes that crash and stay down (crash-stop), crash and come back (crash-recovery), or lie (Byzantine).

## Indirect probes and gossip

A **membership view** is each node's current, possibly stale, belief about who is in the cluster. **Gossip** passes small updates from node to node so those beliefs converge.

SWIM is a well-known detector built this way. Say node A pings B and gets no reply. Before suspecting B, A asks a few other nodes to ping B for it:

```mermaid
sequenceDiagram
  participant A
  participant C
  participant D
  participant B
  A->>B: ping
  Note over A: no ack in time
  A->>C: ping-req(B)
  A->>D: ping-req(B)
  C->>B: ping (times out)
  D->>B: ping
  B-->>D: ack
  D-->>A: ack from B
  Note over A: B stays alive
```

The link from A to B was bad, but D could still reach B, so nobody suspects it.

If no ack comes back at all, A marks B as **suspected** and gossips that. If B hears it, B gossips "alive" with a higher **incarnation number**, which overrides the old suspicion. Only if no "alive" arrives before a timeout is B declared failed.

> [!important]
> A timeout supports suspicion under a timing model. Anything that acts on it, such as reassigning ownership, still needs [[leases-and-fencing|fencing]].

Related: [[quorums-and-anti-entropy|Quorums and Anti-Entropy]], [[raft|Raft]], [[remote-calls-and-deadlines|Remote Calls and Deadlines]].

## Sources

- [SWIM](https://www.cs.cornell.edu/projects/Quicksilver/public_pdfs/SWIM.pdf)
- [Database Internals (O'Reilly)](https://www.oreilly.com/library/view/database-internals/9781492040330/)
