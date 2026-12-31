---
title: Upgrading a Database Fleet
description: How a major MySQL version upgrade becomes a repeatable procedure across many clusters, with replicas upgraded first and a rollback path at every step.
tags: [databases, operations, mysql]
date: 2026-12-27
---

A **database fleet** is the whole set of database servers a company runs, often spread over many clusters. Upgrading a fleet to a new major version means repeating the same careful procedure on each cluster, while applications keep running and a way back stays open.

Think of replacing the engines on a fleet of buses while they keep their routes. You test the new engine on a spare bus, swap it into one bus at a time, keep the old engine nearby for a while, and only scrap the old engines after a full day of normal service.

GitHub upgraded more than 1,200 MySQL hosts, holding over 300 TB across more than 50 clusters, from MySQL 5.7 to 8.0. Planning, testing, and the upgrade took over a year ([Upgrading GitHub.com to MySQL 8.0](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)).

## Why upgrade at all

MySQL 5.7 was nearing end of life. A supported version keeps getting security patches, bug fixes, and performance work, and 8.0 added features such as instant DDL, invisible indexes, and compressed binary logs ([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)).

## Requirements before starting

- Each database must be upgraded within its SLOs (service level objectives, the agreed targets for availability and performance).
- Testing can't find every failure, so rolling back to 5.7 had to be possible without disruption.
- Each cluster is upgraded as a unit, so the upgrade takes a long time, and tooling must run mixed versions ([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)).

Preparation included choosing 8.0 defaults, benchmarking, and making tooling understand both versions. MySQL 8.0 was added to CI next to 5.7 for every application that uses MySQL, which caught incompatibilities and new reserved keywords ([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)).

## The upgrade steps for one cluster

Each cluster has a **primary**, which takes writes, and **replicas**, which copy the primary and serve reads.

```mermaid
flowchart TD
  S1[1: Upgrade replicas to 8.0 gradually, keep some 5.7 replicas] --> S2[2: Serve reads from 8.0 replicas]
  S2 --> S3[3: Put an 8.0 candidate under the 5.7 primary, with 5.7 and 8.0 chains below it]
  S3 --> S4[4: Promote the 8.0 replica to primary with Orchestrator]
  S4 --> S5[5: Upgrade backup and internal servers]
  S5 --> S6{One full 24-hour traffic cycle clean?}
  S6 -->|no| RB[Roll back to 5.7]
  S6 -->|yes| S7[6: Remove the 5.7 servers]
```

1. **Rolling replica upgrades.** Upgrade one replica and check it while it is offline. Then send it production traffic and watch query latency, system metrics, and application metrics. Continue data center by data center, leaving enough 5.7 replicas to take traffic back if needed.
2. **Update replication topology.** Place an 8.0 candidate directly under the 5.7 primary. Below it, keep one chain of 5.7 replicas, not serving traffic but ready for rollback, and one chain of 8.0 replicas serving traffic.
3. **Promote the 8.0 host.** Instead of upgrading the primary in place, promote the 8.0 replica with a graceful failover using Orchestrator, a tool that manages MySQL topology and failovers. Orchestrator was set to exclude 5.7 hosts as failover candidates, so an unplanned failover could not roll back by accident.
4. **Upgrade internal servers** used for backups or non-production work.
5. **Clean up.** After at least one full 24-hour traffic cycle, remove the 5.7 servers.

([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/))

## Why rollback was the hard part

MySQL supports replication from one release to the next higher release, but not explicitly the reverse. After the 8.0 host becomes primary, the idle 5.7 replicas must keep copying from it, or rollback would lose data. In staging, promoting an 8.0 host broke replication on all 5.7 replicas ([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)).

Two causes:

- **Collation.** MySQL 8.0 defaults to the `utf8mb4_0900_ai_ci` collation, which 5.7 does not support. The fix was to set the default encoding to `utf8` and collation to `utf8_unicode_ci`. A **collation** is the rule set for comparing and sorting text.
- **Roles.** MySQL 8.0 added roles for privileges. Configuration management expanded some permissions into role statements, which broke 5.7 replication. The fix was to adjust those permissions during the upgrade window.

([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/))

## Problems found along the way

| Problem | Cause | Fix |
|---|---|---|
| A Java client failed after one host in a Vitess keyspace was upgraded | VTGate, the Vitess proxy, advertises the MySQL version, and the client changed behavior based on it | Update VTGate to advertise 8.0 once a host in the keyspace was upgraded |
| Replica stopped applying changes | A replication bug hit under intensive load with `replica_preserve_commit_order` | Use a version later than 8.0.28, where it was patched |
| Replication delay grew | Heavy write bursts hurt replication delay more on 8.0 | Throttle write workloads based on replication lag |
| Queries passed CI but crashed MySQL in production | Very large `WHERE IN` lists, over tens of thousands of values | Rewrite those queries before continuing; find them with query sampling |

Vitess clusters were upgraded one shard at a time ([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)). See [[sharding-mysql-with-vitess|Sharding MySQL with Vitess]].

## What made it repeatable

Partitioning data earlier helped: workloads were split across clusters, so one failing query blocked only one cluster's upgrade. The trade-off is more clusters, from five at the previous MySQL upgrade to more than 50. Consistent client connection settings, such as the Trilogy client library for the Rails application, made backward replication predictable. On some clusters with many different clients, backward replication broke within hours, which shortened the rollback window ([GitHub Blog](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)).

> [!important]
> Upgrade the copies before the source, and keep the old version replicating until a full traffic cycle passes. Rollback is only real if the old version can still receive the new version's changes.

Related: [[production-scaling-case-studies|Production Scaling Case Studies]], [[replication|Replication]], [[online-data-migrations|Online Data Migrations]].

## Sources

- [Upgrading GitHub.com to MySQL 8.0 (GitHub Blog)](https://github.blog/engineering/infrastructure/upgrading-github-com-to-mysql-8-0/)
