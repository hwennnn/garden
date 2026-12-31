---
title: Systems and Backend Engineering Roadmap
description: A 7-stage path from one machine and SQL basics to storage engine internals, multi-service backends, distributed consensus, and production operations.
tags: [roadmap, backend, distributed-systems]
date: 2026-12-24
---

Systems and backend engineering is the craft of making software stay fast and correct across processes, disks, networks, and partial failures. Work through these seven stages in order—each stage builds directly on the mental models from the one before, and every systems topic page on this wiki is reachable below.

```mermaid
flowchart LR
  S0[0: OS & Network] --> S1[1: SQL & Queries]
  S1 --> S2[2: Storage Internals]
  S2 --> S3[3: Single Service & Infra]
  S3 --> S4[4: Messaging & Idempotency]
  S4 --> S5[5: Distributed Systems]
  S5 --> S6[6: Designs, Perf & Ops]
```

For narrower checklists, see [[paths/backend-engineering|Backend Engineering]], [[paths/databases-and-storage|Databases and Storage]], [[paths/infrastructure-and-platform|Infrastructure and Platform]], and the [[storage-engineering/index|Storage Engineering track]].

## Stage 0: Prerequisites — one machine and one network connection

**What to learn:** Start here with no systems background assumed. Learn what a running program (process) is on Linux, how virtual memory works, how threads avoid corrupting shared variables, and what happens step by step when a browser sends one HTTP request over TCP to your server.

**Read in order:**
- [ ] [[os-networking/processes-and-threads|Processes and Threads]]: what a running server process actually is
- [ ] [[os-networking/virtual-memory|Virtual Memory]]: address spaces, paging, and why RSS differs from virtual size
- [ ] [[os-networking/locks-and-atomics|Locks and Atomics]]: mutexes, memory ordering, and shared state under threads
- [ ] [[os-networking/interprocess-communication|Interprocess Communication]]: pipes, sockets, and shared memory on one host
- [ ] [[os-networking/coroutines|Coroutines]]: how user-space async tasks pause and resume
- [ ] [[os-networking/tcp-and-udp|TCP and UDP]]: streams, flow control, congestion control, and packet loss
- [ ] [[os-networking/http-versions|HTTP Versions]]: HTTP/1.1 head-of-line blocking through HTTP/2 and HTTP/3
- [ ] [[os-networking/request-path|Request Path]]: every hop from DNS and TLS to your handler
- [ ] [[os-networking/linux-tools|Linux Tools]]: inspecting CPU, memory, sockets, and open files on a live host

**Hands-on project:** Write a small HTTP server that handles concurrent requests, measure its latency under load, and inspect its open sockets and CPU time using `ss`, `lsof`, and `perf`.

**You're done when:** You can trace one HTTP request from DNS lookup to response bytes and identify whether a bottleneck is CPU, memory, or waiting on sockets.

## Stage 1: SQL, transactions, and query execution

**What to learn:** Relational modeling, how indexes speed up reads, how isolation levels prevent anomalies, and how to read `EXPLAIN ANALYZE` to catch slow joins and N+1 queries.

**Read in order:**
- [ ] [[databases/database-types|Database Types]]: choosing between OLTP, OLAP, key-value, and document stores
- [ ] [[databases/sql-basics|SQL Basics]]: joins, aggregation, and filtering
- [ ] [[databases/window-functions|Window Functions]]: running totals, rankings, and partitions in SQL
- [ ] [[databases/relational-algebra|Relational Algebra]]: the operators behind SQL execution plans
- [ ] [[databases/functional-dependencies|Functional Dependencies]], [[databases/third-normal-form|3NF]], and [[databases/boyce-codd-normal-form|BCNF]]: schema normalization without update anomalies
- [ ] [[databases/database-indexes|Database Indexes]]: composite keys, covering indexes, and selectivity
- [ ] [[databases/query-execution|Query Execution]]: join algorithms, `EXPLAIN ANALYZE`, and eliminating N+1 queries
- [ ] [[databases/isolation-levels|Isolation Levels]], [[databases/locking|Locking]], and [[databases/multiversion-concurrency-control-(MVCC)|MVCC]]: concurrency control and deadlock avoidance
- [ ] [[databases/stored-procedures|Stored Procedures]], [[databases/plpgsql|PL/pgSQL]], and [[databases/sql-triggers|SQL Triggers]]: logic that lives inside the database

**Hands-on project:** Load 500k synthetic rows into PostgreSQL, reproduce an N+1 query and a sequential scan, capture `EXPLAIN (ANALYZE, BUFFERS)` before and after adding a composite index, and reproduce a two-session deadlock.

**You're done when:** You can read an `EXPLAIN ANALYZE` plan, spot a misestimated join or N+1 loop immediately, and choose the lowest isolation level that still preserves your invariant.

## Stage 2: Storage and database engine internals

**What to learn:** How databases survive crashes, lay out pages on disk, manage the buffer pool, and scale analytical queries across columnar and object storage.

**Read in order:**
- [ ] [[storage-engineering/nvme-vs-hdd|NVMe vs HDD]] and [[storage-engineering/page-cache-and-fsync|Page Cache and fsync]]: hardware latency, dirty pages, and real durability
- [ ] [[databases/slotted-pages|Slotted Pages]] and [[databases/buffer-pool|Buffer Pool]]: page layout and caching disk blocks in RAM
- [ ] [[databases/b-plus-trees|B+ Trees]] and [[databases/lsm-trees|LSM Trees]]: read-optimized vs write-optimized storage engines
- [ ] [[databases/redo-undo-and-binary-log|Redo, Undo and Binary Log]] and [[databases/aries-recovery|ARIES Recovery]]: write-ahead logging and crash recovery
- [ ] [[storage-engineering/column-stores-and-mergetree|Column Stores and MergeTree]] and [[storage-engineering/compression-in-columnar-storage|Columnar Compression]]: why analytical stores scan orders of magnitude less data
- [ ] [[databases/clickhouse|ClickHouse]] ([[databases/clickhouse-architecture|Architecture]], [[databases/clickhouse-storage-layer|Storage]], [[databases/clickhouse-query-processing|Query Processing]], [[databases/clickhouse-integration-and-performance|Integration]]) and [[databases/duckdb-on-object-storage|DuckDB on Object Storage]]
- [ ] [[storage-engineering/write-ahead-logs-on-object-storage|WALs on Object Storage]], [[storage-engineering/distributed-file-systems|Distributed File Systems]], [[storage-engineering/fuse-userspace-filesystems|FUSE]], [[storage-engineering/data-corruption-debugging|Data Corruption Debugging]], [[storage-engineering/performance-tooling|Performance Tooling]], [[storage-engineering/verifying-designs|Verifying Designs]], and [[storage-engineering/practice-path|Storage Practice Path]]

**Hands-on project:** Build a tiny append-only key-value store with a write-ahead log and an in-memory hash index; kill it mid-write with `kill -9` and verify it recovers cleanly on restart.

**You're done when:** You can explain why a write is not durable until `fsync` returns and when to pick a B+ tree over an LSM tree or columnar store.

## Stage 3: Single-service backend, pooling, and containers

**What to learn:** Designing clean APIs, managing database and HTTP connection pools, writing leak-free concurrent server code, and packaging workloads cleanly in containers and Kubernetes.

**Read in order:**
- [ ] [[backend/rest-apis|REST APIs]] and [[backend/grpc|gRPC]]: API contracts, status codes, and typed RPC
- [ ] [[backend/connection-pooling|Connection Pooling]]: PgBouncer modes and client-side pool limits (such as Go `sql.DB`)
- [ ] [[backend/load-balancing|Load Balancing]]: L4 vs L7 routing and health checks
- [ ] [[backend/redis|Redis]]: caches, counters, eviction, and what must stay in the database
- [ ] [[backend/go-concurrency|Go Concurrency]]: goroutines, channels, mutexes, context timeouts, and avoiding leaks
- [ ] [[infra/containers-and-docker|Containers and Docker]]: namespaces, cgroups, OverlayFS, and Dockerfile layer caching
- [ ] [[infra/kubernetes|Kubernetes]]: Pods, Deployments, Services, readiness probes, and rollouts
- [ ] [[infra/observability|Observability]] and [[infra/log-storage-at-scale|Log Storage at Scale]]: metrics, traces, logs, and high-volume log storage

**Hands-on project:** Containerize a Go or Python API service with a multi-stage Dockerfile, wire bounded DB and HTTP pools, expose `/healthz` and `/readyz`, and verify that editing one source file reuses the dependency install layer.

**You're done when:** Your service handles a burst of 200 concurrent requests without exhausting DB connections, leaking goroutines, or dropping in-flight requests on `SIGTERM`.

## Stage 4: Messaging, idempotency, and multi-service workflows

**What to learn:** Making every side effect safe under retries and duplicate delivery, publishing events reliably after local commits, and coordinating work across services without two-phase commit.

**Read in order:**
- [ ] [[backend/idempotency|Idempotency]]: keys, request hashes, and conditional updates
- [ ] [[backend/webhooks|Webhooks]]: signature verification and applying callbacks once
- [ ] [[backend/transactional-outbox|Transactional Outbox]]: atomic state change plus event publishing
- [ ] [[backend/kafka|Kafka]] and [[backend/publish-subscribe|Publish-Subscribe]]: logs, partitions, consumer offsets, and fan-out
- [ ] [[backend/saga-and-tcc|Saga and TCC]]: compensating actions vs try-confirm-cancel across services
- [ ] [[distributed-systems/distributed-transactions|Distributed Transactions]]: what 2PC guarantees and why it blocks
- [ ] [[distributed-systems/durable-workflow-dag|Durable Workflow DAG]] and Temporal ([[distributed-systems/temporal-workflows|Workflows]], [[distributed-systems/temporal-activities|Activities]], [[distributed-systems/temporal-coordination|Coordination]])

**Hands-on project:** Implement an order endpoint that writes an order row and an outbox event in one transaction, publishes to a queue worker, and proves that replaying the same HTTP request or queue message twice creates only one side effect.

**You're done when:** Killing the publisher between the DB commit and queue send loses zero events, and replaying any message produces identical final state.

## Stage 5: Distributed systems, consensus, and resilience

**What to learn:** Replication, partitioning, quorums, consensus, time/ordering, and keeping systems alive under overload, slow dependencies, and partial failures.

**Read in order:**
- [ ] [[distributed-systems/replication|Replication]], [[distributed-systems/partitioning|Partitioning]], and [[distributed-systems/quorums-and-anti-entropy|Quorums and Anti-Entropy]]
- [ ] [[distributed-systems/cap-and-linearizability|CAP and Linearizability]]: partition trade-offs and strong consistency
- [ ] [[distributed-systems/raft|Raft]], [[distributed-systems/replicated-state-machines|Replicated State Machines]], [[distributed-systems/coordination-services|Coordination Services]], and [[distributed-systems/leases-and-fencing|Leases and Fencing]]
- [ ] [[distributed-systems/failure-detection-and-gossip|Failure Detection and Gossip]], [[distributed-systems/event-time-and-watermarks|Event Time and Watermarks]], and [[distributed-systems/mapreduce-and-gfs|MapReduce and GFS]]
- [ ] [[distributed-systems/remote-calls-and-deadlines|Remote Calls and Deadlines]]: absolute deadlines, retry ownership, circuit breakers, and graceful shutdown
- [ ] [[distributed-systems/rate-limiting|Rate Limiting]], [[distributed-systems/high-qps|High QPS]], [[distributed-systems/cdn|CDN]], and [[distributed-systems/littles-law-and-slos|Little's Law and SLOs]]
- [ ] [[distributed-systems/expand-contract-migrations|Expand-Contract Migrations]], [[distributed-systems/scale-and-recovery|Scale and Recovery]], and [[distributed-systems/distributed-systems-gotchas|Distributed Systems Gotchas]]
- [ ] Production case studies, after the concepts above: [[distributed-systems/production-scaling-case-studies|Production Scaling Case Studies]], starting with [[distributed-systems/scaling-postgres-with-read-replicas|Scaling Postgres with Read Replicas]], then [[distributed-systems/logical-then-physical-sharding|Logical Then Physical Sharding]] and [[distributed-systems/sharding-mysql-with-vitess|Sharding MySQL with Vitess]]

**Hands-on project:** Add an absolute deadline, single-layer exponential backoff with jitter, a circuit breaker, and a token-bucket rate limiter to a service calling a mock slow/failing downstream API; verify load sheds cleanly instead of cascading.

**You're done when:** Injecting 50% downstream 500s trips the circuit breaker within seconds, keeps caller latency bounded, and recovers automatically once the dependency heals.

## Stage 6: Worked system designs, sandboxes, performance, and production engineering

**What to learn:** Putting every building block together on real architectures—from checkouts and sandboxes to profile-first performance tuning and reviewable pull requests.

**Read in order:**
- [ ] [[system-design/design-before-code|Design Before Code]]: 7 system design rules and the 12-point pre-code checklist
- [ ] Case studies of real production systems: [[distributed-systems/hot-partitions-and-request-coalescing|Hot Partitions and Request Coalescing]], [[distributed-systems/scaling-message-search|Scaling Message Search]], [[distributed-systems/online-data-migrations|Online Data Migrations]], [[distributed-systems/upgrading-a-database-fleet|Upgrading a Database Fleet]], [[distributed-systems/event-delivery-pipelines|Event Delivery Pipelines]], and [[distributed-systems/global-storage-and-caching|Global Storage and Caching]] (full list on [[distributed-systems/production-scaling-case-studies|Production Scaling Case Studies]])
- [ ] Checkout & money flows: [[system-design/flash-sale|Flash Sale]], [[system-design/coupons|Coupons]], [[system-design/payments|Payments]], [[system-design/refunds|Refunds]], [[system-design/settlement|Settlement]], and [[distributed-systems/ledger-and-reservations|Ledger and Reservations]]
- [ ] Shared & domain systems: [[system-design/async-jobs|Async Jobs]], [[system-design/cache-stampede-and-degradation|Cache Stampede and Degradation]], [[system-design/code-search|Code Search]], [[distributed-systems/feature-and-model-serving|Feature and Model Serving]], [[distributed-systems/market-data-platform|Market Data Platform]], [[distributed-systems/order-management|Order Management]], and [[distributed-systems/reproducible-backtesting|Reproducible Backtesting]]
- [ ] Isolation, browsers & operations: [[system-design/untrusted-code-sandbox|Untrusted Code Sandbox]], [[system-design/microvm-sandbox-internals|How MicroVM Sandboxes Work]], [[system-design/sandbox-runtime-comparison|Sandbox Runtime Comparison]], [[system-design/headless-browser-fleets|Headless Browser Fleets]], and [[infra/agent-operated-cluster|Agent-Operated Cluster]] (for search and crawling systems, see [[paths/web-crawling-and-search|Web Crawling and Search]])
- [ ] Engineering craft: [[engineering-practice/profile-first-performance|Profile-First Performance]] and [[engineering-practice/code-review|Code Review]]

**Hands-on project:** Write a one-page design doc using the 12-point checklist for a flash-sale checkout or async job runner, implement a minimal walking skeleton, profile one hot path before optimizing, and ship the work as small, focused pull requests.

**You're done when:** Every failure mode in your design doc (retries, hot keys, slow dependencies, schema changes) has an automated test that fails when the safeguard is removed.

## Sources

- [Backend and concurrency fundamentals checklist](https://x.com/jahirsheikh8/status/2113555622524494081)
- [Backend engineering topics map](https://x.com/aryan_mittal007/status/2090431678229733508)
- [Design before code](https://x.com/Av1dlive/status/2117660576575066412)
