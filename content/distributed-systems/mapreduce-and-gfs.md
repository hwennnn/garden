---
title: MapReduce and GFS
description: How MapReduce reassigns failed tasks without publishing half-written output, and how GFS orders writes to replicated chunks with leases and chunk versions.
tags: [distributed-systems]
date: 2026-10-26
---

**MapReduce** splits an input into independent map tasks, groups their intermediate records by key, and runs a reduce task over each group. **GFS** (the Google File System) stores large files as replicated chunks on commodity servers. They fit together because they make the same bets: big files that rarely change, large tasks, mostly sequential writes, and recovery by redoing work or reading another copy.

## Coordinator state and reassignment

A coordinator (the paper calls it the master) tracks each task's state and which worker has it. Workers ask for work and report when they finish. If a worker goes quiet, the coordinator hands its task to someone else.

That's safe because a worker writes to a temporary file and only renames it to the final name when done. A half-written file is never mistaken for a result. Since tasks are deterministic, two attempts produce the same output, so it doesn't matter which rename lands.

If a task isn't deterministic (it calls an outside service, or uses randomness), two attempts can produce different results. Then each attempt writes to its own path, and the coordinator picks one winner with a single compare-and-set on a pointer:

```text
09:00:00 map-17 RUNNING on worker A
09:00:10 A stops responding; no pointer selected
09:00:20 map-17 reassigned to worker B
09:00:27 B stores artifact B; pointer set to B
09:00:31 late A stores artifact A; compare-and-set fails
09:00:32 readers still resolve map-17 to B
```

The rule: every task hands exactly one complete output to the next phase, and a late attempt never moves the pointer.

## GFS chunks, leases, and versions

A master holds file and chunk metadata, and chunkservers hold the bytes. Keeping several copies makes a chunk durable, but it doesn't make the copies agree on the order of writes. For that, the master gives one replica a time-limited [[leases-and-fencing|lease]]. That replica, the primary, picks the write order and the others follow it.

- The chunk version increases each time a new lease is granted, so the master can recognize a replica that missed mutations as stale.
- If the lease holder fails, the master waits for the lease to expire before granting a new one.
- A stale replica still holds old bytes. Coming back online doesn't make it current again.

| Mechanism | How it works | Watch out for |
|---|---|---|
| Map task | Transforms one input partition independently | Hidden side effects make reassignment unsafe |
| Reduce task | Combines every value under one key | One hot key can dominate completion time |
| Replicated chunks | Several copies of large, mostly append-only files | Copies alone don't decide which concurrent write wins; the lease holder does |

**Spark** takes the recompute idea further. It remembers the lineage (the chain of steps) that built each partition, so a lost partition can be rebuilt from its inputs instead of copied. That only works when the steps are deterministic and have no outside side effects.

> [!important]
> Reassignment is safe only when an attempt cannot publish partial output and a late attempt cannot overwrite the accepted one.

Related: [[durable-workflow-dag|Durable Workflow DAG]], [[replication|Replication]], [[partitioning|Partitioning]].

## Sources

- [MapReduce paper](https://pdos.csail.mit.edu/6.824/papers/mapreduce.pdf)
- [Google File System paper](https://pdos.csail.mit.edu/6.824/papers/gfs.pdf)
- [Resilient Distributed Datasets (Spark paper)](https://www.usenix.org/system/files/conference/nsdi12/nsdi12-final138.pdf)
- [MIT 6.824 Distributed Systems, Spring 2020](http://nil.csail.mit.edu/6.824/2020/)
