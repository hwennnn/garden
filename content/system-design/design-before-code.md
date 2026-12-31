---
title: Design Before Code
description: Seven system design rules and a 12-point pre-code checklist for defining components, bottlenecks, failure boundaries, and idempotency before writing code.
tags: [system-design, backend]
date: 2026-12-24
---

**Design before code** means writing down a system's parts, how they talk to each other, who owns each piece of data, and what happens when things fail before anyone writes implementation code.

Why does this matter? Imagine building a checkout endpoint by jumping straight into code. It works for one test user. On launch day, a slow payment API causes the browser to retry, charging the same customer twice, and two workers write to the same inventory row at once. Fixing those bugs after launch means rewriting the data model; deciding the rules on one page up front prevents them ([design before code](https://x.com/Av1dlive/status/2117660576575066412)).

```mermaid
flowchart LR
  C[Components] --> I[Interfaces & contracts]
  I --> D[Data ownership & access patterns]
  D --> F[Failure modes: retries, limits, CAP]
  F --> Code[Implementation + rule tests]
```

## Seven rules to decide up front

1. **Name components, interfaces, and data ownership.** List every service and the exact database tables it owns so two parts of the system never mutate the same state blindly.
2. **Find the bottleneck at 10× load.** Ask what runs out first when traffic grows tenfold, such as CPU, database connections, one hot row, or a third-party API, then choose vertical scaling (a bigger machine) or horizontal scaling (more machines) ([[high-qps|High QPS]]).
3. **Pick your CAP trade-off per dataset.** During a **network partition** (when two servers cannot reach each other), the CAP theorem says a store must either return possibly stale data or refuse the request. Decide which behavior each table needs ([[cap-and-linearizability|CAP and Linearizability]]).
4. **Cache on purpose.** A **cache** keeps fast copies of answers in memory, but stale copies cause bugs. Write down the expiration time (TTL), how stale entries are cleared (invalidation), and what gets dropped when memory fills up (eviction) ([[cache-stampede-and-degradation|Cache Stampede and Degradation]]).
5. **Queue the slow stuff.** Move slow or retryable work, such as sending emails, calling third-party webhooks, or processing uploads, onto a **message queue** so background workers handle it off the user's request path ([[async-jobs|Async Jobs]], [[kafka|Kafka]]).
6. **Guard the edges.** Put **rate limits** (caps on calls per second) on every loop and external API, and add **circuit breakers** (switches that fail fast when a downstream service is down) so one broken dependency cannot stall your whole app ([[rate-limiting|Rate Limiting]], [[remote-calls-and-deadlines|Remote Calls and Deadlines]]).
7. **Make retries safe with idempotency.** An **idempotent** operation produces the same result whether it runs once or five times. Attach a unique idempotency key to every write or external send so network retries never double-charge or double-send ([[idempotency|Idempotency]]).

## The 12-point pre-code checklist

Before building a new service, by hand or with a coding agent, write a short design note that answers these twelve questions in order ([design before code](https://x.com/Av1dlive/status/2117660576575066412)):

1. **Architecture:** What are the components, their interfaces, and the data each one owns?
2. **Capacity:** What is the load today and at 10×? What breaks first?
3. **Load balancing:** How is work spread so no single worker is overloaded ([[load-balancing|Load Balancing]])?
4. **Caching:** What gets cached, how is it invalidated, and which entries are evicted first?
5. **Availability:** Which parts run one after another, and which run in parallel? What happens if each one fails?
6. **Scaling:** Does each component scale up (a bigger machine) or out (more machines), and why?
7. **Storage:** Write down the reads and writes first, then pick SQL or NoSQL. Flag any **N+1 queries** (running one query per row in a loop instead of one combined query) ([[query-execution|Query Execution]]).
8. **Consistency:** For each piece of data, during a network partition, does it serve possibly stale data or refuse the request?
9. **Async:** Which slow or retryable work goes on a message queue? Who produces the messages, and who consumes them?
10. **Circuit breakers:** For every external call, what is the failure threshold, the fallback, and the alert?
11. **Rate limits:** What written limit applies to every loop, fan-out and external API call?
12. **Idempotency:** Does every write or send carry an idempotency key so retries never repeat it?

For each rule, add a test that fails when the rule is broken.

## Multi-agent systems follow the same rules

Running several autonomous agents is operating a distributed system ([design before code](https://x.com/Av1dlive/status/2117660576575066412)). Each agent acts like a service, scheduled routines act like queue consumers, saved memory acts like a cache that goes stale unless invalidated, external tools need circuit breakers and rate limits, and irreversible actions need idempotency keys and approval gates.

> [!important]
> Decide data ownership, 10× bottlenecks, failure rules, and idempotency keys on one page before writing code, and pair each rule with a test.

Related: [[system-design/index|System Design]], [[backend/index|Backend]], [[distributed-systems/distributed-systems-gotchas|Distributed Systems Gotchas]], [[paths/systems|Systems and Backend Roadmap]].

## Sources

- [Design before code: 7 rules and 12-step system design checklist](https://x.com/Av1dlive/status/2117660576575066412)
