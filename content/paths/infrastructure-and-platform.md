---
title: Infrastructure and Platform Roadmap
description: "An ordered checklist for learning infrastructure: Linux and networking, Kubernetes, observability, and coordination."
tags: [roadmap, infra]
date: 2026-10-28
---

Infrastructure and platform work keeps services running: machines, networks, clusters, and the signals that show when something breaks. Learn one host first, then the fleet.

## Fundamentals

The OS and network every platform runs on.

- [ ] [[os-networking/processes-and-threads|Processes and Threads]]: what a container really runs
- [ ] [[os-networking/virtual-memory|Virtual Memory]]: memory limits and OOM kills
- [ ] [[os-networking/tcp-and-udp|TCP and UDP]]: connections, ports, and handshakes
- [ ] [[os-networking/http-versions|HTTP Versions]]: what proxies and load balancers speak
- [ ] [[os-networking/request-path|Request Path]]: DNS, TLS, and proxies end to end
- [ ] [[os-networking/linux-tools|Linux Tools]]: debugging a host from a shell
- [ ] [[storage-engineering/nvme-vs-hdd|NVMe vs HDD]]: picking disks for a workload

## Core

Running and watching services.

- [ ] [[infra/kubernetes|Kubernetes]]: pods, signals, and charts
- [ ] [[infra/observability|Observability]]: metrics, logs, and traces
- [ ] [[backend/load-balancing|Load Balancing]]: routing traffic to healthy instances
- [ ] [[distributed-systems/cdn|CDN]]: caching at the edge
- [ ] [[distributed-systems/littles-law-and-slos|Little's Law and SLOs]]: capacity and reliability targets
- [ ] [[storage-engineering/performance-tooling|Performance Tooling]]: profiling CPU, disk, and I/O
- [ ] [[security/oauth-and-sso|OAuth and SSO]]: identity across services
- [ ] [[engineering-practice/ci-test-selection|CI Test Selection]]: fast pipelines on large repos
- [ ] [[engineering-practice/code-review|Code Review]]: the check every change passes
- [ ] [[engineering-practice/verification|Verification]]: proving a change works before rollout

## Advanced

Coordination and recovery across many machines.

- [ ] [[distributed-systems/coordination-services|Coordination Services]]: config, discovery, and leader election
- [ ] [[distributed-systems/leases-and-fencing|Leases and Fencing]]: safe ownership when nodes stall
- [ ] [[distributed-systems/failure-detection-and-gossip|Failure Detection and Gossip]]: knowing which nodes are alive
- [ ] [[distributed-systems/raft|Raft]]: consensus behind many control planes
- [ ] [[distributed-systems/replicated-state-machines|Replicated State Machines]]: the model consensus serves
- [ ] [[distributed-systems/scale-and-recovery|Scale and Recovery]]: growing and healing a fleet
- [ ] [[distributed-systems/durable-workflow-dag|Durable Workflow DAG]]: pipelines that survive restarts
- [ ] [[system-design/untrusted-code-sandbox|Untrusted Code Sandbox]]: isolating code you did not write
- [ ] [[system-design/code-search|Code Search]]: indexing and searching large codebases
- [ ] [[storage-engineering/verifying-designs|Verifying Designs with TLA+ and Fault Injection]]: proving a design before it fails

