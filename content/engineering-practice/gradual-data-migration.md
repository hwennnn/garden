---
title: Gradual Data Migration
description: Moving a system off one database onto a distributed warehouse without a big-bang cutover, using A/A tests and per-workload switches.
tags: [engineering-practice, databases]
date: 2026-11-03
---

A gradual data migration moves workloads from an old store to a new one a slice at a time, with a way back for each slice. It replaces a single risky cutover with many small, reversible ones ([source](https://yizhang7210.com/company/unit21/)).

The example: a product outgrew a single Postgres database and moved to distributed ingestion into a partitioned data warehouse.

```mermaid
flowchart LR
  In[ingest] --> Old[old pipeline: Postgres]
  In --> New[new pipeline: warehouse]
  Old --> AA{A/A compare}
  New --> AA
  Sw[switch per customer / rule / run] --> Old
  Sw --> New
```

## The hidden dependency: sequential IDs

Much of the system assumed the database handed out sequential IDs. Distributed ingestion into a partitioned warehouse can't promise that. So the work was not only changing the ID type, but also removing every place that relied on IDs being ordered, including rewriting many joins. That took several months.

The general lesson: before moving off a single database, list what it gives you for free, such as ordered IDs, and find who depends on it.

## Making it safe

- **A/A tests.** Run the new pipeline next to the old one on the same input and compare outputs automatically, so ingestion stays backward compatible.
- **Fine-grained switches.** Flags per customer, per rule and per execution move each workload between backends, and back if needed.
- **Tolerate a messy middle.** At one point three backends ran at once. That was hard to maintain, but it avoided a big-bang cutover.

> [!important]
> Every slice you move should have a switch that moves it back.

Related: [[change-data-capture|Change Data Capture]], [[Verification]].

## Sources

- [A data infrastructure migration, told end to end](https://yizhang7210.com/company/unit21/)
