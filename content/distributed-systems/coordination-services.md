---
title: Coordination Services
description: What a ZooKeeper-style service is for, why its decisions come from version-checked state, and why it should hold small facts rather than payloads.
tags: [distributed-systems]
date: 2026-10-26
---

A **coordination service** such as ZooKeeper stores small shared facts (membership, active configuration, leader ownership) and orders updates to them. It's much simpler than a general database on purpose: it holds a few small records and makes sure everyone agrees on the order they changed.

## How it works

- Each record has a version number. A **conditional update** writes only if the version still matches, so two clients cannot both win.
- An **ephemeral** record is tied to a client session and removed when the session ends. Group membership and locks are built on this.
- A **watch** is a one-time notice that a record changed, so the client re-reads it. It is not a durable work queue.

So a decision like "who is leader" comes from ordered, version-checked records, not from whichever heartbeat happened to arrive last.

## Where it fails

Say a client pauses (a long GC, a frozen VM) for longer than its session. The service ends the session and gives the lock to someone else. The first client wakes up and still thinks it holds the lock.

The fix is on the resource being protected: it checks an ownership number that goes up with each new owner, and rejects writes with an old one. This is the same [[leases-and-fencing|fencing token]] idea used for leases.

## What belongs there

| Store here | Store elsewhere |
|---|---|
| Active configuration version | Documents, images, large blobs |
| Worker membership | High-volume task backlog |
| Leader discovery | Job outputs and results |

> [!important]
> Keep the coordination plane narrow. It decides who owns what; the payloads live in storage built for their size.

## A related design

**Chain replication** is a different way to replicate: updates flow through an ordered chain of replicas and reads are served from the tail, which has seen every committed update.

Related: [[raft|Raft]], [[distributed-transactions|Distributed Transactions]].

## Sources

- [ZooKeeper paper](http://nil.csail.mit.edu/6.824/2020/papers/zookeeper.pdf)
- [MIT 6.824 schedule](http://nil.csail.mit.edu/6.824/2020/schedule.html)
