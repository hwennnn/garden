---
title: Distributed Systems Gotchas
description: Common failure patterns in distributed services, each with its symptom, cause, and fix.
tags: [distributed-systems]
date: 2026-10-26
---

Common traps in services that talk over a network and share state. Each one lists what you see, why it happens, and how to fix it.

> [!important]
> If you remember one: a timeout doesn't mean the request failed. Make every retried write idempotent.

### Retry storm

**Symptom:** A slow dependency turns into a full outage, and its request rate rises while it is struggling.
**Cause:** Several layers each retry independently, so attempts multiply (three layers of three attempts give 27 leaf attempts).
**Fix:** Give one layer [[remote-calls-and-deadlines|retry ownership]], with backoff, jitter, and the remaining absolute deadline.

### Treating a timeout as a failure

**Symptom:** Duplicate charges or duplicate rows after a retried write.
**Cause:** The reply was lost after the server committed; the caller assumed failure.
**Fix:** Send a stable operation key, look the outcome up before resending, and make the write [[idempotency|idempotent]].

### Paused worker writes late

**Symptom:** Two workers both "complete" the same task, and the older result overwrites the newer.
**Cause:** A lease expired during a pause, the task was reassigned, and the first worker resumed.
**Fix:** Check an attempt token and an unexpired lease on database time, and fence external sinks. See [[leases-and-fencing|Leases and Fencing]].

### Reading your own write from a follower

**Symptom:** A user saves a change, refreshes, and sees the old value.
**Cause:** The read went to an asynchronous follower that had not applied the write yet.
**Fix:** Return a log-position token on write and make reads wait for it, or route to the leader. See [[replication|Replication]].

### One hot key

**Symptom:** One partition saturates while the rest sit idle.
**Cause:** The partition key concentrates a viral product or the newest time range on one owner.
**Fix:** Spread reads of the hot key over several cache copies by adding a small suffix to the key. Keep a counter that must stay exact, like stock left, in one row with short transactions. Load-test with the busiest key, not an average one. See [[partitioning|Partitioning]].

### Contracting a migration too early

**Symptom:** Old binaries crash or misread rows during a rollout or rollback.
**Cause:** The old representation was removed while old code or old rows still existed.
**Fix:** Follow [[expand-contract-migrations|expand-contract]] and contract only after both are gone.
