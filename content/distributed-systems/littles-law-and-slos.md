---
title: Little's Law and SLOs
description: Little's Law relates work in a system to arrival rate and time spent, and SLOs turn measured behavior into release decisions.
tags: [distributed-systems]
date: 2026-10-26
---

**Little's Law** says the average amount of work inside a system equals the arrival rate times the average time each item spends inside: $L = \lambda T$.

Think of a coffee shop. If 2 customers arrive per minute and each stays 5 minutes, about 10 customers are inside on average.

## A worked example

Measure all three numbers over the same window and the same boundary, for example from "job accepted" to "job finished", over one steady hour:

```text
arrival rate  λ = 80 jobs/s
time inside   T = 90 ms = 0.090 s
jobs inside   L = 80 × 0.090 = 7.2 jobs
```

The law only talks about averages. It doesn't tell you how many workers to run. Bursts, slow tails, and dependencies all matter, so size capacity from load tests and queue-age data too. Percentiles also don't plug into it: a p99 latency is not an average.

## SLI, SLO, error budget

- A **service-level indicator (SLI)** is something you measure, such as the share of jobs that finish within ten minutes.
- A **service-level objective (SLO)** is a target for that SLI over a window, such as 99.9% over 30 days.
- The **error budget** is what's left over: 0.1% of jobs may miss.

The budget drives decisions. While there's budget left, ship features. When it runs out, slow down risky changes and fix reliability. "It should be highly available" isn't an SLO until it names the indicator, the target, and the window.

> [!important]
> Little's Law ties together averages measured over the same window. Use it to sanity-check numbers, not to size for peaks.

Related: [[observability|Observability]], [[remote-calls-and-deadlines|Remote Calls and Deadlines]].

## Sources

- [Google SRE: Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)
- [Little's law (Wikipedia)](https://en.wikipedia.org/wiki/Little%27s_law)
