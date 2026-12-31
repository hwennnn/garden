---
title: Agent Infra Foundations
description: The general backend skills under every step of the agent infra path, from distributed systems and API design to data modeling, reliability, feature flags, and design docs.
tags: [agent-infra-engineering]
date: 2026-10-28
---

These are the general backend skills that every step of the agent infra path uses. Trace and eval systems are ordinary backend systems underneath, so the same basics decide whether they hold up.

## Distributed systems

Ingest, storage, and workers all run on many machines that fail on their own. You need to reason about partial failure, timeouts, and what "committed" means. Start with [[cap-and-linearizability|CAP and Linearizability]], [[replication|Replication]], [[partitioning|Partitioning]], and [[remote-calls-and-deadlines|Remote Calls and Deadlines]]. *Designing Data-Intensive Applications* covers the same ground in one book.

## API design

An ingest endpoint and a query API are contracts other teams build on. Version them, page with cursors, return clear errors, and make writes idempotent ([[rest-apis|REST APIs]], [[grpc|gRPC]], [[idempotency|Idempotency]]). The public API Improvement Proposals (AIPs) are a detailed style guide for resource-oriented APIs.

## Data modeling

Much of a system's speed comes from how its data is laid out. Know when a row store fits and when a column store does, and how keys decide access paths ([[database-indexes|Database Indexes]], [[column-stores-and-mergetree|Column Stores and MergeTree]]).

## Reliability and observability

Set service level objectives (SLOs) before you tune anything ([[littles-law-and-slos|Little's Law and SLOs]]). An observability platform needs its own metrics, logs, and traces; you can't debug the ingest path with the system it feeds ([[observability|Observability]]).

## Feature flags and safe rollout

A new schema, grader, or ingest path should go out behind a flag, to a few tenants first, with a quick off switch. Pair flags with [[expand-contract-migrations|expand and contract migrations]] so rolling back never needs a data fix. OpenFeature is a vendor-neutral flag API.

## Design docs

A design doc states the problem, the options, the chosen one, and why, before code is written. It is where you write down failure modes, capacity numbers, and rollout steps, and where reviewers catch problems cheaply.

> [!important]
> Write capacity numbers down early: spans per second, bytes per span, days kept. Most design choices on this path follow from them.

## Sources

- [Designing Data-Intensive Applications](https://dataintensive.net/)
- [API Improvement Proposals](https://google.aip.dev/)
- [Site Reliability Engineering book](https://sre.google/sre-book/table-of-contents/)
- [OpenFeature](https://openfeature.dev/)
- [Design docs at scale](https://www.industrialempathy.com/posts/design-docs-at-google/)
