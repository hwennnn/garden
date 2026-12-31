---
title: Verifying Designs with TLA+ and Fault Injection
description: Model checking storage and replication designs with TLA+, then testing real implementations under injected faults.
tags: [storage-engineering]
date: 2026-10-26
---

Distributed storage bugs hide in rare mixes of crashes, slow messages and retries. Two techniques find them. **Model checking** tests the design, often before the code exists. **Fault injection** breaks the real running system on purpose ([[verification|Verification]]).

## TLA+

TLA+ describes a system as a state machine: some variables, a starting state, and actions that change the state. The TLC model checker tries every reachable state for a small setup (say three nodes and two values). When a property fails, it prints the exact sequence of steps that broke it.

```tla
VARIABLES log, commitIndex
TypeOK == commitIndex \in 0..Len(log)

\* Safety: committed entries never change
CommittedStable ==
  [][\A i \in 1..commitIndex : log'[i] = log[i]]_<<log, commitIndex>>
```

- **Safety** means nothing bad ever happens. Example: two replicas never commit different values at the same index.
- **Liveness** means something good eventually happens, given fair scheduling.
- Crashes and lost messages only get checked if you write them as actions in the model.

The TLA+ industrial-use page collects reports of design bugs that companies found this way before writing code. The [[raft|Raft]] TLA+ spec is a good one to read first.

## Fault injection

A model only checks the design. Bugs in the code show up only when you test the code.

- **Jepsen-style testing**: run concurrent clients, inject partitions, crashes, and clock skew, record a history of operations, then check it against a consistency model such as linearizability ([[cap-and-linearizability|CAP and Linearizability]]).
- **Disk faults**: make the disk return EIO, drop or tear writes, or fail fsync. The dm-flakey and dm-error device-mapper targets, or an LD_PRELOAD shim, can do this ([[page-cache-and-fsync|Page Cache, fsync, and Durability]]).
- **Crash-consistency testing**: the dm-log-writes target records every block write in order. You replay them up to any point, as if power was cut there, and check that recovery works.

| Technique | Finds | Misses |
|---|---|---|
| TLA+ model checking | Design flaws in small configurations | Code bugs |
| Fault injection | Implementation bugs under failure | Rare paths not exercised |

> [!important]
> Write the invariants down first. Both a model checker and a fault-injection checker are only as good as the properties they test.

## Sources

- [The TLA+ home page](https://lamport.azurewebsites.net/tla/tla.html)
- [Learn TLA+](https://learntla.com/)
- [Jepsen analyses](https://jepsen.io/analyses)
- [Raft TLA+ specification](https://github.com/ongardie/raft.tla)
- [dm-flakey documentation](https://docs.kernel.org/admin-guide/device-mapper/dm-flakey.html)
- [TLA+ industrial use](https://lamport.azurewebsites.net/tla/industrial-use.html)
- [dm-log-writes](https://docs.kernel.org/admin-guide/device-mapper/log-writes.html)
