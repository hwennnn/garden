---
title: Lakehouse
tags: [data-platforms]
date: 2026-10-26
description: A lakehouse stores tables as files in object storage with a transaction log on top; Databricks shows how control, access rules and table versions are split.
---

A **lakehouse** keeps table data as plain files in object storage but still gives you database-style transactions on top. Think of it as a data lake with a transaction log bolted on. Databricks is a common example, and its design splits into three parts: where the services run, who may touch which table, and which files make up each version of a table.

```mermaid
flowchart TB
  subgraph CP[Control plane]
    App[Web app and backend services]
    UC[Unity Catalog: who may access what]
  end
  subgraph Compute[Compute plane]
    Job[Jobs and notebooks read and write data]
  end
  subgraph Store[Cloud object storage]
    Log[Delta transaction log]
    Files[Parquet data files]
  end
  App --> Job
  UC -->|grants| Job
  Job --> Log
  Log -->|lists files per version| Files
```

## Control plane and compute plane

[Databricks splits its platform in two](https://docs.databricks.com/aws/en/getting-started/high-level-architecture):

- The **control plane** runs the backend services and the web app, inside the Databricks account rather than the customer's cloud account.
- The **compute plane** is where data actually gets processed. Serverless compute runs in the Databricks account, in the workspace's region, isolated per customer. Classic compute runs in the customer's own cloud account and network.

Above both sits the **account**, which holds users, groups, service principals, SSO, workspaces and catalog metastores. A **workspace** is where people load data, explore it, schedule jobs and train models. Notebooks and workspace files are stored separately from table data.

## Unity Catalog: who may touch what

[Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/get-started) handles access control, lineage, auditing and discovery across workspaces.

- A **metastore** attaches to workspaces. One metastore can serve several workspaces in the same region, so they all see the same tables with the same rules.
- Names have three parts, `catalog.schema.table`, so a job, a notebook and another workspace can all point at the same table without copying files.
- **Lineage** tracks how data flows through tables, notebooks, jobs and pipelines, down to single columns.

## Delta Lake: which version you read

[Delta Lake](https://docs.databricks.com/aws/en/delta/) is the storage layer under these tables: Parquet files plus a transaction log that gives ACID transactions. It is the default table format on Databricks, and the log format is open, so other engines can read it too.

- Every write creates a new table version. Readers use the log to see what changed or to query an old version.
- Data and log both live in cloud object storage. Don't edit them by hand: a file in the folder may not belong to the current version, and a "removed" file may still belong to an old one.
- Schemas are checked on write.
- The same table can be read as a batch query or as a stream, and a change feed can list row-level changes between versions.

All of this comes from the log, without a second copy of the data.

## Keeping the parts apart

| Part | Answers |
|---|---|
| Control plane | Where do the account, workspace app and catalog services run? |
| Compute plane | Where does a job read and write the bytes? |
| Unity Catalog | Who may read or change this table, and what is its full name? |
| Delta transaction log | Which files make up the current version of this table? |

> [!important]
> Permissions and versions are separate. A grant doesn't pick which snapshot you read, and a commit doesn't decide who may see it.

## Sources

- [Databricks high-level architecture](https://docs.databricks.com/aws/en/getting-started/high-level-architecture)
- [Get started with Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/get-started)
- [What is Delta Lake?](https://docs.databricks.com/aws/en/delta/)
