---
title: Backend Engineering Roadmap
description: "An ordered checklist for learning backend engineering, from OS and networking to multi-service correctness."
tags: [roadmap, backend]
date: 2026-10-28
---

Backend engineering is building the services behind an app: APIs, data, queues, and the failures between them. Work top to bottom; each stage leans on the one before.

## Fundamentals

How one machine and one connection behave, before anything is spread out.

- [ ] [[os-networking/processes-and-threads|Processes and Threads]]: what a running server actually is
- [ ] [[os-networking/virtual-memory|Virtual Memory]]: why memory use and swapping look the way they do
- [ ] [[os-networking/locks-and-atomics|Locks and Atomics]]: how shared state stays correct under threads
- [ ] [[os-networking/interprocess-communication|Interprocess Communication]]: how processes on one host talk
- [ ] [[os-networking/tcp-and-udp|TCP and UDP]]: the transport under every request
- [ ] [[os-networking/http-versions|HTTP Versions]]: what changed from HTTP/1.1 to HTTP/3
- [ ] [[os-networking/request-path|Request Path]]: every hop from a client to your handler
- [ ] [[os-networking/linux-tools|Linux Tools]]: how to look inside a live server
- [ ] [[databases/sql-basics|SQL Basics]]: the query language most services speak
- [ ] [[databases/isolation-levels|Isolation Levels]]: what concurrent transactions are allowed to see
- [ ] [[databases/database-indexes|Database Indexes]]: why one query is fast and another scans

## Core

The building blocks of a typical service.

- [ ] [[backend/rest-apis|REST APIs]]: how to shape resources and status codes
- [ ] [[backend/grpc|gRPC]]: typed RPC between services
- [ ] [[backend/webhooks|Webhooks]]: pushing events to other systems safely
- [ ] [[backend/connection-pooling|Connection Pooling]]: reusing database connections under load
- [ ] [[backend/load-balancing|Load Balancing]]: spreading traffic across instances
- [ ] [[backend/redis|Redis]]: caching, counters, and simple locks
- [ ] [[backend/kafka|Kafka]]: a durable log for events between services
- [ ] [[backend/publish-subscribe|Publish-Subscribe]]: fan-out messaging patterns
- [ ] [[backend/idempotency|Idempotency]]: making retries safe
- [ ] [[backend/go-concurrency|Go Concurrency]]: goroutines and channels for server code
- [ ] [[python/asyncio|Asyncio]]: concurrent I/O in Python services
- [ ] [[os-networking/coroutines|Coroutines]]: how async code pauses and resumes
- [ ] [[security/oauth-and-sso|OAuth and SSO]]: how users and apps get authorized
- [ ] [[system-design/async-jobs|Async Jobs]]: moving slow work off the request path
- [ ] [[system-design/cache-stampede-and-degradation|Cache Stampede and Degradation]]: what happens when the cache misses at once

## Advanced

Correctness across several services and stores.

- [ ] [[backend/transactional-outbox|Transactional Outbox]]: writing to a database and a queue together
- [ ] [[backend/saga-and-tcc|Saga and TCC]]: multi-step business transactions without 2PC
- [ ] [[distributed-systems/distributed-transactions|Distributed Transactions]]: what 2PC gives and costs
- [ ] [[distributed-systems/remote-calls-and-deadlines|Remote Calls and Deadlines]]: timeouts, retries, and budgets
- [ ] [[distributed-systems/rate-limiting|Rate Limiting]]: protecting a service from overload
- [ ] [[distributed-systems/high-qps|High QPS]]: what changes at very high request rates
- [ ] [[distributed-systems/expand-contract-migrations|Expand-Contract Migrations]]: schema changes without downtime
- [ ] [[distributed-systems/littles-law-and-slos|Little's Law and SLOs]]: sizing and setting targets with numbers
- [ ] [[distributed-systems/distributed-systems-gotchas|Distributed Systems Gotchas]]: the failures that bite most often
- [ ] [[system-design/flash-sale|Flash Sale]]: a worked design under a traffic spike
- [ ] [[system-design/payments|Payments]]: a worked design where money must be exact
- [ ] [[system-design/refunds|Refunds]]: reversing money flows safely
- [ ] [[system-design/coupons|Coupons]]: limited-use resources under concurrency
- [ ] [[system-design/settlement|Settlement]]: reconciling with outside parties
- [ ] [[engineering-practice/code-review|Code Review]]: catching problems before they ship
- [ ] [[engineering-practice/verification|Verification]]: checking a change actually works
- [ ] [[distributed-systems/ledger-and-reservations|Ledger and Reservations]]: double-entry and holds

