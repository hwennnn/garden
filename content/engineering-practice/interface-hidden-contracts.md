---
title: Hidden Contracts in Interfaces
description: Dependency inversion says depend on abstractions, but latency, resource use and failure modes leak through every interface.
tags: [engineering-practice, software-design]
date: 2026-11-03
---

Dependency inversion is the "D" in SOLID: code should depend on abstractions, not concrete implementations. The usual example is business logic calling a data-access interface, with several implementations it doesn't need to know about ([Is the Dependency Inversion principle a fad?](https://www.pseudofreedom.com/p/is-the-dependency-inversion-principle)).

The catch is that a function signature leaves out behavior callers really depend on. Implementation details matter, and not only because of Hyrum's Law (every observable behavior ends up depended on by someone).

```mermaid
flowchart TB
  L[business logic] --> I["UserRepository.get_all_users()"]
  I --> M[in-memory: a few ms]
  I --> W[data warehouse: ~30 s]
```

## What the signature hides

**Latency.** `get_all_users()` says nothing about how long it takes. An in-memory version might return in milliseconds and a warehouse-backed one in 30 seconds. Timeouts, circuit breakers and deadlines exist because callers do care.

**Resource use.** Memory, network calls, data transferred and disk space all matter to the caller. On a platform with hard limits or paid quotas, a hotfix that queries once per row instead of in groups can produce a huge bill.

**Failures.** Callers care how a function can fail. Java's checked exceptions put failure modes in the signature. People argue about how the compiler enforces them, less about the idea.

## What to do about it

Keep using dependency inversion, but widen what counts as the abstraction. Document and enforce time limits, resource limits and failure modes as part of the contract, not as hidden details. For Python, a small package called `liang` annotates how long a function may take and what to do when it overruns.

> [!important]
> If two implementations differ 1,000x in latency, they don't share one contract, whatever the type checker says.

Related: [[api-surface-design|API Surface Design]], [[Code Review]].

## Sources

- [Is the Dependency Inversion principle a fad?](https://www.pseudofreedom.com/p/is-the-dependency-inversion-principle)
