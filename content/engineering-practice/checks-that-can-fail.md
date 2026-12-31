---
title: Checks That Can Fail
description: Gotchas where a monitoring check or script guard returns green no matter what, and the drill that catches them.
tags: [engineering-practice, observability]
date: 2026-11-03
---

A check you have never seen fail is not a check. A broken check and a passing check give the same output: silence and a green mark. So before trusting a check, make it fail on purpose: change the input, move the threshold or point it at a known-bad state, and confirm it goes red ([source](https://pinglin.tw/blog/the-cluster-you-do-not-watch/)).

> [!important]
> Confirm the effect, not the action. Having run a command is not proof it worked.

### The guard runs as the wrong user

**Symptom:** a cleanup script reports a directory deleted, but the old state is still there.
**Cause:** the existence check ran as an ordinary user against a path under a root-only parent. To that user, a path that exists and one that doesn't both look missing, so the delete was skipped and the confirmation passed.
**Fix:** run the check with the same privilege as the action it guards.

### The alert can never fire, or always fires

**Symptom:** a PromQL rule looks right in review but fires forever or never.
**Cause:** comparison binds tighter than set operators, so a threshold written after a join filters the join key, not the value.
**Fix:** add parentheses, then force the rule red once.

### The query reads the oldest record

**Symptom:** a log check reports a value from a previous boot.
**Cause:** log queries return oldest-first by default, so "first match" is the earliest line. It stays hidden while old and new values agree.
**Fix:** sort newest-first and test after changing the value.

### The lookback window is shorter than the job

**Symptom:** a drift alert never fires.
**Cause:** results land every six hours, but the rule only looks back five minutes, so most of the time it evaluates against nothing.
**Fix:** match the window to the job interval, and alert when no result arrives.

### The component vouches for itself

**Symptom:** a replica reports a leader, matching indices and "up", yet does nothing.
**Cause:** every self-reported flag is true on its own while the member is stuck.
**Fix:** alert on a value two parties must agree on: progress against the leader, replication lag, or consumer-group offsets. In one case the leader advanced about 150 entries in 30 seconds while the member advanced zero.

Related: [[Verification]], [[agent-operated-cluster|Agent-Operated Cluster]].

## Sources

- [The Cluster You Do Not Watch](https://pinglin.tw/blog/the-cluster-you-do-not-watch/)
