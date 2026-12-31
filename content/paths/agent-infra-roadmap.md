---
title: Agent Infrastructure and Harnesses Roadmap
description: "A stage-by-stage path from a 70-line tool loop to multi-tenant, durable agent runtimes."
tags: [roadmap, ai-infra]
date: 2026-12-24
---

Agent infrastructure is the trusted code around a language model: the tool loop, permissions, budgets, orchestration, and durable execution. Work top to bottom; each stage builds on the one before and ends with a small build check.

```mermaid
flowchart LR
  S0[0: Prerequisites] --> S1[1: Minimal Harness]
  S1 --> S2[2: Tools & Safety]
  S2 --> S3[3: Orchestration]
  S3 --> S4[4: Cloud Runtime]
  S4 --> S5[5: Long-Horizon & Self-Tuning]
```

## Stage 0: Prerequisites

**What to learn:** Before building an agent loop, know three basics: **HTTP APIs** (how web clients and servers exchange requests), **idempotency** (making sure a retried request does not run a side effect twice), and **structured output** (forcing a model to reply in strict JSON your code can parse safely). Start by learning when plain code beats an agent.

- [ ] [[backend/rest-apis|REST APIs]]: request/response contracts for run APIs
- [ ] [[backend/idempotency|Idempotency]]: preventing duplicate side effects on retry
- [ ] [[ai-infra/autonomy-ladder|Autonomy Ladder]]: single call vs retrieval vs workflow vs bounded agent
- [ ] [[ai-infra/structured-output|Structured Output]]: validating model replies as untrusted input
- [ ] [[ai-infra/agent-infra-and-harnesses|Agent Infrastructure and Harnesses]]: full architecture map

**Exercise:** Take one multi-step workflow you run today and map each step on the autonomy ladder. Replace at least two LLM steps with plain deterministic code.

**You're done when:** You can explain why a fixed workflow beats a free-form loop for predictable steps, and every model boundary validates JSON before acting.

## Stage 1: Build a minimal harness from scratch

**What to learn:** How the observe-model-tool loop runs, why minimal 4-tool harnesses often beat bloated setups, and how to test a loop without live API calls.

- [ ] [[ai-infra/agent-harness|Agent Harness]]: the core loop, tool contract, and six-stage tool pipeline
- [ ] [[ai-infra/minimal-coding-agent|Build a Minimal Coding Agent]]: 70-line working loop with read, edit, shell, traces, and sessions
- [ ] [[ai-infra/testing-agents-and-harnesses|Testing Agents and Harnesses]]: testing tools and loop state with a stub model
- [ ] [[ai-infra/switching-agent-models|Switching to a Weaker Model]]: model-harness coupling and fair benchmarking

**Exercise:** Write a CLI agent from scratch with four tools (`read`, `edit`, `write`, `bash`), a 15-step cap, a JSONL trace log, and a stub-model unit test that exercises both valid and failing tool calls.

**You're done when:** Your loop completes a real file-edit task, stops cleanly on a step cap, and passes stub-model tests offline in under 2 seconds.

## Stage 2: Tools, permissions, and budgets

**What to learn:** Keeping tool calls safe, loading MCP tools without blowing the context window, and capping spend before a run starts.

- [ ] [[ai-infra/tool-engineering|Tool Engineering]]: schema design, deferred tool discovery, output shaping, and actionable error feedback
- [ ] [[ai-infra/tool-publishing|Tool Publishing]]: OpenAPI bindings, code execution with MCP, and call-time permission checks
- [ ] [[security/mcp-authorization|MCP Authorization]]: OAuth and scoped tokens for tool servers
- [ ] [[ai-infra/agent-guardrails|Agent Guardrails]]: allow/ask/deny policies, pre-edit checkpoints, and human approvals
- [ ] [[ai-infra/prompt-injection|Prompt Injection]]: defending against instructions hidden in tool output
- [ ] [[ai-infra/agent-budgets|Agent Budgets]]: reserve-then-settle cost and token caps
- [ ] [[ai-infra/usage-metering|Usage Metering]]: counting every event once for billing and quotas
- [ ] [[ai-infra/agent-tracing-architecture|Agent Tracing Architecture]]: event-sourced spans, execution journal vs trace, and ClickHouse + content-addressed S3 blobs
- [ ] [[ai-infra/agent-trace-ingestion-sampling-and-debugging|Agent Trace Ingestion, Sampling, and Debugging]]: idempotent ingestion, tail sampling, cost attribution, and trace replay

**Exercise:** Add a permission policy table (`allow`, `checkpoint`, `ask`, `deny`), a pre-edit file snapshot, and a reserve-then-settle budget guard to your Stage 1 harness.

**You're done when:** A denied tool never runs, a destructive edit can roll back to its snapshot, and a run with insufficient balance refuses to start before the first model call.

## Stage 3: Multi-agent control planes and routing

**What to learn:** Splitting coordination from execution so specialist contexts stay clean and parallel workers don't collide.

- [ ] [[ai-infra/router-worker-agents|Router and Worker Agents]]: thin orchestrators, isolated specialists, and event subscriptions
- [ ] [[ai-infra/dynamic-workflows|Dynamic Agent Workflows]]: planner-worker DAGs and parallel checks
- [ ] [[ai-infra/agent-planning-and-replanning|Agent Planning and Replanning]]: task decomposition, DAG plans, replanning triggers, and horizon error compounding
- [ ] [[ai-infra/agent-search-and-reflection|Agent Search and Reflection]]: Best-of-N, Tree of Thoughts, LATS/MCTS, and grounded verbal reflection
- [ ] [[ai-infra/parallel-agent-patterns|Parallel Agent Patterns]]: hillclimb, arena, swarm, and adversarial review
- [ ] [[ai-infra/mixed-model-agent-teams|Mixed-Model Agent Teams]]: pairing a stronger planner/reviewer with a faster executor
- [ ] [[ai-infra/chief-of-staff-agent|Chief-of-Staff Agent]]: delegating to fresh subagents with shared state
- [ ] [[ai-infra/delegating-to-agents|Delegating to Agents]]: scoping outcomes and reviewing agent work
- [ ] [[ai-infra/working-with-coding-agents|Working with Coding Agents]]: verification habits and ambitious prompts
- [ ] [[ai-infra/agent-team-setup|Coding Agents Across a Team]]: scaling agent workflows across an engineering org
- [ ] [[ai-infra/software-factory|Software Factory]]: automated multi-agent pipelines

**Exercise:** Build a thin deterministic router (<200 lines) that classifies a request and dispatches to two isolated specialist workers (for example, a SQL reader and a chart writer), each seeing only its own tools and instructions.

**You're done when:** Neither specialist can see the other's prompt or tools, and the router handles classification and validation without calling an LLM for routing logic.

## Stage 4: Production cloud runtimes and adapters

**What to learn:** Decoupling runs from client connections, surviving crashes mid-tool-call, wrapping multiple harnesses behind one API, and isolating tenants.

- [ ] [[ai-infra/agent-run-api|Agent Run API]]: async run resources, public state projections, and streaming
- [ ] [[ai-infra/harness-adapters|Harness Adapters]]: wrapping different harnesses behind one event format
- [ ] [[ai-infra/durable-runs|Durable Runs]]: leases, fencing, and unknown tool outcomes
- [ ] [[ai-infra/long-lived-agent-architecture|Long-Lived Agent Architecture]]: durable mailboxes, crash delivery states, item-task-dispatch verification, and reconciliation loops
- [ ] [[ai-infra/temporal-agent-workflows|Temporal Agent Workflows]]: durable loops, activities, and approval signals
- [ ] [[ai-infra/multi-tenant-agent-runtime|Multi-tenant Agent Runtime]]: admission control, sandbox-as-a-tool, and fairness
- [ ] [[system-design/sandbox-snapshots-and-warm-pools|Sandbox Filesystem Snapshots and Warm Pools]]: CoW filesystems, restore hazards, warm pool sizing, and session hibernation
- [ ] [[ai-infra/agent-terminals|Terminals for Coding Agents]]: separating core agent processes from UI surfaces
- [ ] [[ai-infra/browser-agents|Browser Agents]]: DOM pruning, accessibility trees, visual grounding, and action verification
- [ ] [[ai-infra/phone-agents|Phone Agents on Android]]: driving non-CLI device surfaces safely
- [ ] [[ai-infra/agent-infrastructure-gotchas|Agent Infrastructure Gotchas]]: the twelve runtime failures that show up first

**Exercise:** Wrap your harness behind an async `POST /runs` and `GET /runs/:id` API backed by SQLite or Postgres with an intent-then-result tool log. Kill the worker process mid-run and resume from the log.

**You're done when:** Restarting the worker recovers the run without duplicating an already-completed side effect, and clients can disconnect and reconnect without losing events.

## Stage 5: Long-horizon autonomy, observability, and self-tuning

**What to learn:** Keeping agents running for hours or days without state drift, tracing every step, and turning run logs into safe improvements.

- [ ] [[ai-infra/long-running-harness|Long-Running Agent Harness]]: the 7-file floor, external state, and inspectable evidence
- [ ] [[ai-infra/always-on-agents|Always-On Agents]]: server-side loops, async tools, and progress watchdogs
- [ ] [[ai-infra/persistent-agents|Persistent Agents]]: schedules, queues, multiplayer permissions, and external kill switches
- [ ] [[ai-infra/llm-observability|LLM Observability]]: end-to-end traces, latency, and cost routing
- [ ] [[ai-infra/self-tuning-agents|Self-Tuning Agents]]: background improvers and run-log trees
- [ ] [[ai-infra/self-improving-agent-loops|Self-Improving Agent Loops]]: worker, checker, truth map, and blind A/B skill edits

**Exercise:** Run a multi-step task with an external state file (`goal`, `evidence`, `next_step`), a watchdog timer, and a post-run trace analyzer that proposes one guardrail or skill fix from real failure logs.

**You're done when:** You can pause the run overnight, resume in a fresh process with zero conversation history, and verify every step from the trace log.