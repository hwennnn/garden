---
title: Load Balancing
description: L4 vs L7 load balancers, smooth weighted round robin, consistent hashing, and a ladder for finding the bottleneck as traffic grows.
tags: [backend]
date: 2026-10-26
---

A **load balancer** spreads traffic across healthy servers so no single server gets swamped. It usually also runs health checks, ends TLS, enforces timeouts and decides routing.

```mermaid
flowchart LR
  C[clients] --> LB[load balancer]
  LB --> A[server a]
  LB --> B[server b]
  LB -. health check fails, no traffic .-> X[server c]
```

## L4 vs L7

| | L4 (transport) | L7 (application) |
|---|---|---|
| Sees | IP addresses and ports | the full HTTP request |
| Can route by | connection | path, header or cookie |
| Cost | cheaper, just forwards packets or connections | more work per request, more control |
| Example rule | "spread TCP connections on port 443" | "send `/api/*` to the API pool" |

## Weighted selection

Weighted round robin sends more traffic to stronger servers. The smooth variant avoids sending a heavy server's whole share in one clump. Each round, every server's `current` grows by its weight; the largest wins and is pushed back by the total:

```python
servers = [{"name": "a", "weight": 5, "current": 0},
           {"name": "b", "weight": 1, "current": 0},
           {"name": "c", "weight": 1, "current": 0}]

def choose_server():
    total = sum(s["weight"] for s in servers)
    best = None
    for s in servers:
        s["current"] += s["weight"]
        if best is None or s["current"] > best["current"]:
            best = s
    best["current"] -= total
    return best["name"]

print([choose_server() for _ in range(7)])
```

With weights 5, 1, 1 it prints `['a', 'a', 'b', 'a', 'c', 'a', 'a']`: a gets five of seven picks, spread out. A plain weighted round robin could send all five of a's picks in a row.

**Consistent hashing** picks a server from a hash of the request key instead. When a server joins or leaves, only a small share of keys move to a new server, so the same key (say, a user ID) mostly keeps landing on the same server.

## Scaling dimensions

A load balancer is one piece of scaling. Each part of the system has its own small and large version:

| Dimension | Small | Large |
|---|---|---|
| Compute | One app server | Stateless replicas, autoscaling, load balancing, graceful deploys |
| Database | One relational database | Indexes, read replicas, [[connection-pooling|pooling]], [[partitioning|partitioning]], archival |
| Cache | Optional in-process | Distributed cache, hot-key mitigation, invalidation |
| Async work | Inline | Queues, workers, retries, DLQ, idempotent processing |
| Operations | Manual debugging | Metrics, traces, SLOs, alerts, runbooks |

## Bottleneck ladder

When things slow down, check these in order, from the outside in:

1. **Traffic**: rate, burstiness, payload size, endpoint mix, client retries, bots.
2. **Compute**: CPU, thread-pool exhaustion, event-loop blocking, GC pauses, lock waits, throttling.
3. **Dependencies**: database latency, pool waits, cache hit ratio, queue lag, timeout budgets.
4. **Data**: index use, table growth, hot partitions, replica lag, large scans, compaction.
5. **Recovery**: load shedding, circuit breakers, backoff, degradation, and rollback before new complexity.

> [!important]
> Going from 100 users to a million is not one trick. Find the saturated resource first, then change only what it needs.

Related: [[request-path|Request Path]], [[high-qps|High QPS]], [[cache-stampede-and-degradation|Cache Stampede and Degradation]].

## Sources

- [nginx: smooth weighted round-robin balancing (commit)](https://github.com/nginx/nginx/commit/52327e0627f49dbda1e8db695e63a4b0af4448b1)
- [Consistent hashing (Wikipedia)](https://en.wikipedia.org/wiki/Consistent_hashing)
- [Addressing Cascading Failures (Google SRE book)](https://sre.google/sre-book/addressing-cascading-failures/)
