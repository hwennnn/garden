---
title: Multi-tenant Agent Runtime
tags: [ai-infra]
date: 2026-10-26
aliases: [multi-tenant runtime]
description: "A control plane decides which tenants' runs get in and where they go, and a data plane runs them in isolation."
---

A **multi-tenant agent runtime** runs agents for many customers (tenants) on one shared platform, without letting them see or slow down each other. It splits into two parts: a **control plane** that stores what was asked for and decides admission, placement, policy and recovery, and a **data plane** that actually executes the [[durable-runs|runs]].

## Four words to know

- **Admission:** deciding whether new work may come in at all.
- **Backpressure:** telling producers that something downstream is full, so they slow down.
- **Fairness:** how tenants share capacity when there isn't enough for everyone.
- **Isolation:** one tenant's run can't read, change or use up another tenant's resources.

Isolation has to hold everywhere a tenant's data goes: storage, credentials, queues, traces, files, caches and billing. Checking it only in the UI is not enough.

## Capacity is more than CPU

Capacity has many limits at once: active runs, queued runs, CPU, memory, tokens, tool calls, outside requests, file bytes and spend. Keep some capacity in reserve so cancellation and cleanup can still run when the system is full.

Scaling on queue depth adds workers as ready work piles up, but it ignores how expensive each job is and how long it has waited. Scale on queue age, resource demand, active work, how busy downstream services are, and how long a worker takes to start.

Autoscaling also reacts only after demand shows up. Admission control and dropping low-priority work protect the system during that gap.

## Where runs are placed

| Placement | How it works | Trade-off |
|---|---|---|
| Pools per workload type | Separate pools for interactive, batch and code work | Capacity is split up and can sit idle |
| One shared pool | Quotas and fair scheduling | A noisy tenant affects more others |
| Dedicated pool | One tenant gets its own workers | Lower utilization |

A shared pool usually needs three things: admission limits per tenant, round-robin scheduling so one busy tenant can't starve the rest, and a tenant check wherever data is read or written. Runs also write an append-only event log with increasing cursors, so a client that disconnects can resume without seeing duplicates ([[agent-run-api|Agent Run API]]).

## Uptime is not quality

Operational metrics tell you whether the service is up. Evaluations tell you whether the agent did the right thing. A correct answer can still be unsafe, expensive, slow or impossible to reproduce, so score both the outcome and the steps taken. Pin the input, environment, model, harness, tools and runtime policy so a run can be replayed.

A **trace** links one run's model calls, tool calls, state changes, policies and files. Tie metrics and evaluations to the same run id, and strip sensitive data when you collect it.

When something goes wrong, look for the first stage that broke:

```mermaid
flowchart LR
  Input[input and task] --> Retrieval[retrieval and context]
  Retrieval --> Decision[decision]
  Decision --> Execution[execution]
  Execution --> Recovery[recovery]
  Recovery --> Synthesis[final answer and sources]
```

Two metrics can move in opposite directions. Retrieval recall can go up while answer quality goes down, because the context got noisier. Faithfulness can go up while task completion goes down, because the agent refuses to answer too often.

## Decoupling sessions from sandboxes

A **sandbox** is an isolated container or virtual machine (VM) where untrusted agent code runs safely. Tying an agent session's lifetime to one long-lived VM turns every host crash or deploy into lost work. Managed platforms such as Ramp's **Laminar** use a **sandbox-as-a-tool** model: store the agent definition, conversation history, and turn state in Postgres and object storage (S3), drive the loop with durable workflows (Temporal), and spin up isolated sandboxes only when a tool call needs a computer ([Building Laminar](https://builders.ramp.com/post/building-laminar), [announcement](https://x.com/kir_lev/status/2112632058837344749)).

Treat interactions as non-blocking by default so users can queue messages, steer an active run, or answer approval prompts without holding a worker process open. Running stateless workers as disposable "cattle" keeps deploys safe and lets capacity scale independently of active sessions.

> [!important]
> More workers only make a wrong policy run faster. Fair admission protects tenants during a spike, and evaluation tells you whether the work is right.

Related: [[agent-infra-and-harnesses|Agent Infrastructure and Harnesses]], [[harness-adapters|Harness Adapters]], [[agent-infrastructure-gotchas|Agent Infrastructure Gotchas]].

## Sources

- [Building Laminar (Ramp Builders Blog)](https://builders.ramp.com/post/building-laminar)
- [Ramp Laminar announcement](https://x.com/kir_lev/status/2112632058837344749)
