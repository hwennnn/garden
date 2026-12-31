---
title: High QPS
tags: [distributed-systems]
date: 2026-10-26
aliases: [high QPS]
description: "Where to look when a service has to answer a very high query rate: the edge, caches, the database, background work, and more machines."
---

**QPS** (queries per second) is how many requests a service answers each second. There's no fixed number where it becomes "high". It's high when one machine, one database, or one hot path can't keep up.

The usual fix is to stop requests before they reach the expensive part. Each layer below takes some load off the next one.

```mermaid
flowchart LR
  U[Clients] --> CDN[CDN]
  CDN --> LB[Load balancer + rate limit]
  LB --> App[Stateless app servers]
  App --> Cache[Cache]
  Cache --> DB[(Database: replicas, shards)]
  App --> Q[Queue] --> W[Background workers]
```

## In front of the app

- **Load balancing** spreads requests across servers, with a proxy like Nginx or Envoy, or simply DNS round robin.
- A **[[cdn|CDN]]** answers repeated requests for the same content from the edge, so they never reach you.
- A **[[rate-limiting|rate limiter]]** (token bucket or leaky bucket) caps how fast one client can send.
- On the client, HTTP/2 multiplexing sends many requests over one connection. See [[HTTP Versions]].

## Reads and writes

A cache such as [[Redis]] or Memcached serves repeated reads from memory. For the database itself, the main tools are:

- **Connection pooling**, so each request doesn't open a new connection.
- **Query tuning** and indexes, so each query does less work.
- **Read replicas**, so reads spread across copies.
- **Sharding**, once one table's write rate is the limit. See [[partitioning|Partitioning]].

## Work that can wait

If the caller doesn't need the result right away, don't do the work inside the request. Put a message on a queue such as [[Kafka]] or RabbitMQ and let background workers handle it ([[Publish-Subscribe]]). The request returns fast, and workers absorb bursts at their own pace.

## More machines

Adding servers only helps when the app is **stateless**, meaning any server can handle any request. Then Kubernetes or a cloud autoscaling group can add and remove copies as load changes.

When one dependency gets slow, a **circuit breaker** (libraries such as Hystrix or Sentinel) stops calling it for a while, so the slowness doesn't spread to every caller. A service mesh such as Istio or Linkerd can apply the same traffic rules between services.

> [!important]
> Find the layer that's actually saturated before adding machines. More app servers don't help if every request still hits the same database row.

Related: [[cache-stampede-and-degradation|Cache Stampede and Degradation]], [[remote-calls-and-deadlines|Remote Calls and Deadlines]], [[scaling-postgres-with-read-replicas|Scaling Postgres with Read Replicas]].
