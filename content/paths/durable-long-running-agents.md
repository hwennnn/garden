---
title: Durable and Long-Running Agents Roadmap
description: A staged roadmap from basic agent loops to durable workflows, microVM sandboxes, headless browser fleets, short-lived credentials, governance, and trace-to-eval pipelines.
tags: [roadmap, ai-infra]
date: 2026-12-24
---

A **durable agent** is an AI program that can work on a task for hours or days, survive server restarts without losing progress or repeating side effects, and pause safely when it needs a human to approve a risky action.

This roadmap starts from zero background in durable systems and takes you step by step from a basic single-turn script to running multi-day agents in production. Work through the stages in order: each stage builds on the previous one with readings, a hands-on build, and a concrete check so you know when to move on.

```mermaid
flowchart LR
  S0[Stage 0: Prerequisites] --> S1[Stage 1: Durable Runs]
  S1 --> S2[Stage 2: Workflows & Long Horizons]
  S2 --> S3[Stage 3: Sandboxes & Browser Fleets]
  S3 --> S4[Stage 4: Credentials & Governance]
  S4 --> S5[Stage 5: Traces to Evals]
  S5 --> S6[Stage 6: Multi-Tenant Operations]
```

## Stage 0: Prerequisites

**What to learn:** How distributed state stays consistent across retries, timeouts, and process crashes, and how a single-session agent loop works before adding durability.

**Read in order:**
- [ ] [[backend/idempotency|Idempotency]]: making repeated requests safe
- [ ] [[distributed-systems/leases-and-fencing|Leases and Fencing]]: stopping stale workers from corrupting state
- [ ] [[system-design/async-jobs|Async Jobs]]: accepting long work and running it under leases
- [ ] [[ai-infra/agent-harness|Agent Harness]]: the basic model-and-tool loop
- [ ] [[ai-infra/agent-budgets|Agent Budgets]]: reserving context and spend bounds up front

**Hands-on project:** Build a 100-line CLI (command-line) agent loop with two tools (read file, HTTP POST to a mock server) that enforces a hard step limit and token budget.

**You're done when:** Killing the process mid-run shows you exactly what breaks (lost progress, duplicate POSTs), and your budget check stops a runaway loop before it exceeds its cap.

## Stage 1: Durable runs and crash recovery

**What to learn:** Saving run state outside process memory, writing intent before tool calls and results after, reconciling timed-out actions, and preventing concurrent session forks.

**Read in order:**
- [ ] [[ai-infra/durable-runs|Durable Runs]]: state machines, operation logs, prune-and-spill, and reconciliation
- [ ] [[ai-infra/concurrent-session-writes|Concurrent Session Writes]]: locking and leases when two processes resume one session
- [ ] [[ai-infra/agent-run-api|Agent Run API]]: starting, streaming, and cancelling runs over HTTP
- [ ] [[agent-infra-engineering/queues-and-workflows|Queues and Workflows]]: why queues alone do not guarantee safe side effects

**Hands-on project:** Back your Stage 0 loop with SQLite. Store run state and an operation log (intent + deterministic operation id + outcome) in separate tables, spill large tool outputs to disk with byte offsets, and reconcile unfinished intents on restart.

**You're done when:** You can `kill -9` the worker right after a tool request leaves and before the response returns, restart a second worker, and finish the run with zero duplicate side effects.

## Stage 2: Workflow engines and long horizons

**What to learn:** Moving the loop onto a durable workflow engine (activities, heartbeats, Continue-As-New, deploy drains, approval signals) and structuring multi-day tasks with externalized control planes and independent evaluators.

**Read in order:**
- [ ] [[ai-infra/temporal-agent-workflows|Temporal Agent Workflows]]: deterministic orchestration, heartbeats, Continue-As-New, and signals
- [ ] [[ai-infra/long-running-harness|Long-Running Agent Harness]]: external state, sprint contracts, independent evaluators, and recovery notes
- [ ] [[ai-infra/always-on-agents|Always-On Agents]]: server-side loops, sleepable machines, and watchdogs
- [ ] [[ai-infra/persistent-agents|Persistent Agents]]: goal-oriented agents that wake on events and improve over time

**Hands-on project:** Port your durable loop to Temporal (Python or TypeScript SDK). Put model calls and tool calls in separate activities with 30-second heartbeats, pause on a write tool using a signal approval gate, and trigger `Continue-As-New` every 50 steps.

**You're done when:** You can restart the worker mid-activity, park a run for an hour waiting for an approval signal, approve it with the exact operation id, and watch it resume and complete cleanly.

## Stage 3: Sandboxes and headless browser fleets

**What to learn:** Choosing the right kernel isolation layer (containers, gVisor, Kata Containers, Firecracker), cutting cold start with snapshots and copy-on-write memory, locking down egress, and scaling deterministic headless Chromium fleets.

**Read in order:**
- [ ] [[system-design/untrusted-code-sandbox|Untrusted Code Sandbox]]: job lifecycle, quotas, and artifact quarantine
- [ ] [[system-design/microvm-sandbox-internals|How MicroVM Sandboxes Work]]: KVM, Firecracker, cgroups v2, snapshots, CoW RAM, and nftables egress
- [ ] [[system-design/sandbox-runtime-comparison|Sandbox Runtime Comparison]]: choosing between runc, gVisor, Kata Containers, and Firecracker
- [ ] [[system-design/headless-browser-fleets|Headless Browser Fleets]]: Playwright/CDP pools, non-root isolation, memory recycling, and deterministic rendering

**Hands-on project:** Stand up a sandboxed tool runner (Firecracker or non-root container with cgroup limits and default-deny egress) plus a Playwright worker pool that recycles Chromium every 20 jobs and renders a fixed-clock HTML scene into deterministic PNG frames.

**You're done when:** A hostile script inside the sandbox cannot reach the public internet or metadata endpoints, and two consecutive browser renders of the same scene produce identical frame hashes under a hard memory cap.

## Stage 4: Short-lived credentials and governance

**What to learn:** Replacing static API keys with host-side secret gateways and short-lived workload identity tokens, and enforcing deterministic policy checks across cloud and local desktop agents.

**Read in order:**
- [ ] [[security/mcp-authorization|MCP Authorization]]: audience-bound OAuth tokens for tool servers
- [ ] [[security/agent-credential-brokering|Agent Credential Brokering]]: dummy-token gateways, STS/OIDC, SPIFFE, and run-scoped attribution
- [ ] [[ai-infra/agent-guardrails|Agent Guardrails]]: input, output, tool, and step checks in the loop
- [ ] [[security/local-agent-governance|Local Agent Governance]]: OPA/Cedar policy engines, Landlock/Bubblewrap/Seatbelt sandboxes, and append-only audit logs

**Hands-on project:** Put a host-side credential proxy in front of your sandbox so the guest holds only a dummy token, wire a Cedar or OPA policy check before every tool call, and wrap local shell execution in Bubblewrap + Landlock (or macOS Seatbelt) with an append-only audit log.

**You're done when:** Dumping all environment variables inside the sandbox reveals zero real API keys, an unapproved write tool is deterministically denied by policy, and every decision appears in an append-only audit log outside the workspace.

## Stage 5: Observability and trace-to-eval loops

**What to learn:** Emitting OpenTelemetry GenAI spans across durable runs, storing trajectories as queryable tables, mining traces for failures and cost anti-patterns, and turning real incidents into regression evals.

**Read in order:**
- [ ] [[ai-infra/llm-observability|LLM Observability]]: single-trace structure, prompt-cache prefixes, and cost per success
- [ ] [[agent-infra-engineering/otel-trace-ingestion|OpenTelemetry Trace Ingestion]]: OTLP batching, memory limits, and backpressure
- [ ] [[agent-infra-engineering/trajectories-as-data|Agent Trajectories as Data]]: modeling spans, retries, and tool calls as tables
- [ ] [[ai-infra/trace-to-eval-pipeline|Trace-to-Eval Pipeline]]: GenAI semantic conventions, trace mining, and promoting failures into evals
- [ ] [[agent-infra-engineering/learning-loops|Learning Loops]]: turning trace findings into verified harness improvements

**Hands-on project:** Instrument your Temporal agent workflow with OpenTelemetry (`invoke_agent`, model, and `execute_tool` spans carrying `run_id` and `op_id`), inject three real tool failures, and write a script that exports scrubbed failing spans into an offline regression eval suite.

**You're done when:** Every retry appears as a distinct span under one trace id, no secrets appear in exported spans, and your regression eval catches all three injected failures before a code change merges.

## Stage 6: Multi-tenant production operations

**What to learn:** Sharing one durable agent platform safely across tenants with fair scheduling, admission control, usage metering, and runtime failure runbooks.

**Read in order:**
- [ ] [[ai-infra/multi-tenant-agent-runtime|Multi-tenant Agent Runtime]]: admission control, placement, and separating uptime from quality
- [ ] [[agent-infra-engineering/multi-tenant-fair-scheduling|Multi-Tenant Fair Scheduling]]: preventing one noisy tenant from starving others
- [ ] [[agent-infra-engineering/llm-calls-at-scale|LLM Calls at Scale]]: provider rate limits, retries, and circuit breakers
- [ ] [[ai-infra/usage-metering|Usage Metering]]: counting and attributing tenant spend accurately
- [ ] [[ai-infra/agent-infrastructure-gotchas|Agent Infrastructure Gotchas]]: common runtime failure modes and fixes

**Hands-on project:** Run a load test with two simulated tenants — one submitting normal 3-step jobs and one flooding the queue with 50-step jobs — and verify fair scheduling, per-tenant budget caps, and accurate usage metering.

**You're done when:** The normal tenant's p95 queue wait stays flat during the flood, the noisy tenant stops cleanly at its reserved budget, and metered usage reconciles against trace token totals.
