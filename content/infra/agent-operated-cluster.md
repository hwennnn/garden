---
title: Agent-Operated Cluster
description: An operations loop where an agent reads every signal but can only change the cluster through a reviewed pull request.
tags: [infra, agents, gitops]
date: 2026-11-03
---

In an agent-operated cluster, alerts go to an agent, and the agent's only way to change anything is a pull request. It can read everything but write nothing directly ([source](https://pinglin.tw/blog/the-cluster-you-do-not-watch/)).

The point is to stop needing a person to stare at dashboards. Signals get precise enough for a machine to act on, and a human is interrupted only when the machine should not act alone.

## The loop

```mermaid
flowchart LR
  A[alert rule] --> Ch[chat channel]
  Ch --> Ag[agent: read-only]
  Ag --> PR[pull request]
  PR --> CI[CI + review]
  CI --> R[reconciler]
  R --> K[cluster]
  K --> A
```

The agent can query metrics, logs and the Kubernetes API, but holds no credential that can mutate production. So review and CI sit in the path by construction, not by policy. An agent that can edit production is only as safe as its best moment. One that can only open pull requests is as safe as your merge process.

Logs matter as much as metrics. Metrics show that something stopped and when. The log line just before the flatline shows why, which is the difference between a PR that restarts something and a PR that changes a number. A log store that indexes labels (namespace, pod, container) forces each query to name a stream first, which keeps an agent's search limited to what alerted.

## Alerts and dashboards

- Alerts split by severity into two channels: one wakes a human, one the agent watches.
- Every rule carries a runbook URL, so detection and response ship together.
- Every threshold comes from a measured distribution, such as a multi-day maximum, never a vendor default. A stock "red above 80" applied to bytes paints the panel red forever, and people learn to ignore it.
- A panel earns its place by changing somebody's next action. Dashboards and alert rules live in git and go through the same PR path.

## Three tiers of self-healing

| Tier | What it does | Limit |
|---|---|---|
| Configuration | Tune a default so the failure is survivable | Needs measurement of your own throughput |
| Reconciliation | Continuously restore declared state (GitOps) | Cannot fix something unhealthy that matches its spec |
| Gated repair | Scripts for destructive fixes that prove safety before each step | Must be written per repair |

The tiers are in order of value. Configuration comes first because one changed number often prevents more pages than any repair script. In one incident, a replicated member kept 5,000 log entries for catch-up. At a measured 543 entries per minute that was nine minutes. Any longer stall needed a full snapshot, and snapshots often failed. Raising retention to 50,000 moved the cliff to about ninety minutes, for a few hundred megabytes.

A gated repair does a real write through a healthy peer before deleting anything, refuses to touch a member that is still making progress, and re-reads the effect before reporting success.

## The layer no reconciler watches

DNS, repositories, object storage and cloud projects are managed by Terraform, which converges only when you run it. Between runs, console edits drift silently. The fix: run `plan` on a schedule and alert on a non-empty result, and alert again when no result arrives at all, because a disabled job and a clean fleet both look like silence. Use `prevent_destroy` on stateful resources and keep state in a versioned remote store.

A daily read-only digest first proves its data source is live, then names the checks it could not run.

> [!important]
> Take write access away from the agent and give it to the merge process you already trust.

See [[checks-that-can-fail|Checks That Can Fail]] for the verification rule behind this, [[Kubernetes]] for reconciliation, and [[Observability]] for the signals.

## Sources

- [The Cluster You Do Not Watch](https://pinglin.tw/blog/the-cluster-you-do-not-watch/)
