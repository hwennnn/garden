---
title: Thread Safety
tags: [python, internals]
date: 2026-10-26
aliases: [thread safety]
description: Invariants that stay true under interleaving, and the four conditions that make a lock wait permanent.
---

Code is thread-safe when its rules still hold no matter how threads interleave. The [[Global Interpreter Lock (GIL)|GIL]] keeps the interpreter's own data safe. It does not protect your data. That is your lock's job.

A rule like "the balance never goes negative" is called an invariant. To keep it, hold one lock across the whole check-and-update, not just the write.

## A wallet that stays non-negative

Ten threads each try to charge 30 from a wallet that holds 100:

```python
import threading

class Wallet:
    def __init__(self, balance):
        self._balance = balance
        self._lock = threading.Lock()

    def charge(self, amount):
        with self._lock:              # check and update together
            if self._balance < amount:
                return False
            self._balance -= amount
            return True
```

Exactly 3 charges succeed and the balance ends at 10. Without the lock, two threads can both pass the check before either subtracts.

A few habits keep this simple:

- Keep the lock next to the state it guards, and expose methods instead of raw fields.
- Readers take the same lock, so they never see a half-done update.
- Copy what you need under the lock, release it, then log or call the network.

A lock only works inside one process. Two processes or two servers don't share memory, so coordinate them with a database, a queue or a lease.

### Treating the GIL as a data lock

**Symptom:** Two threads both pass a balance check, and the balance goes negative.

**Cause:** The interpreter can switch threads between the check and the store.

**Fix:** Hold your own lock around the full check-and-update, as `charge` does.

## Deadlock

A deadlock is two or more threads each waiting on a lock the other holds, forever. It needs all four of these conditions, so breaking any one prevents it:

- **Mutual exclusion:** only one owner at a time. Immutable data avoids locks entirely.
- **Hold and wait:** a thread keeps one lock while asking for another. Take both together, or release first.
- **No preemption:** nobody can take a lock away. A timeout tells you that you're stuck, but it does not fix half-done state.
- **Circular wait:** the waits form a loop. Always take locks in one global order.

Bank transfers show the classic trap. If every transfer locks "source, then target", a transfer A→B and a transfer B→A can each grab one lock and wait on the other. Fix it by locking the account with the smaller ID first.

```mermaid
flowchart LR
  T1["transfer A→B holds A"] -->|"waits for"| B["lock B"]
  T2["transfer B→A holds B"] -->|"waits for"| A["lock A"]
```

## Stopping threads

Python has no safe way to kill a thread. Shut down cooperatively: stop taking new work, signal workers, let them finish or reject what they hold, then exit.

> [!important]
> A fixed lock order makes deadlock impossible, but only if every code path follows it.

## Sources

- [threading](https://docs.python.org/3/library/threading.html)
- [Deadlock (Coffman conditions)](https://en.wikipedia.org/wiki/Deadlock_(computer_science))
