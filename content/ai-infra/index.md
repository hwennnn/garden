---
title: AI Infra
tags: [ai-infra, hub]
date: 2026-10-26
aliases: [agent infrastructure]
description: "Code that lets a model pick actions while your own trusted code checks, runs and records them."
---

Agent infrastructure is the code that lets a model pick actions toward a goal while your own trusted code decides what actually happens. The model suggests the next step. The runtime checks it, runs it, keeps the run alive, and records what happened.

```mermaid
flowchart LR
  Model[model] -->|suggests a step| Runtime[runtime]
  Runtime --> Authority[checks permission]
  Runtime --> Effects[runs the tool]
  Runtime --> Lifecycle[keeps the run alive]
  Runtime --> Evidence[records what happened]
```

These pages assume you already know HTTP, databases and queues.

## Words used on these pages

- A **model** maps input text to output text. On its own it can't change anything in the world.
- An **agent** is a program that calls a model in a loop to choose actions toward a goal.
- A **harness** is the instructions, context, tools, permissions and stop rules for one kind of task.
- The **runtime** runs the loop and owns permissions, side effects, budgets and recovery.
- A **tool** is a typed function the agent may call. A **tool call** is the model's proposed name and arguments; the **observation** is the result that comes back.
- A **run** is one requested execution with a durable ID. A **step** is one model turn or tool action inside it.
- **Context** is what the model sees on the next call. **State** is what the run needs to continue. **Memory** is information kept across steps on purpose.

## How much should the model decide?

Give the model a decision only when plain code can't make it. [[Autonomy Ladder]] walks through the order: one call, retrieval, a fixed workflow, then a bounded agent. [[Prompting Techniques]] has a worked prompt example.

## The loop and its checks

Start with [[agent-infra-and-harnesses|Agent Infrastructure and Harnesses]] (or follow the [[paths/agent-infra-roadmap|Agent Infrastructure and Harnesses roadmap]]) for the full path from a minimal loop to cloud runtimes. [[Agent Harness]] is the loop that checks each proposal before running it. [[minimal-coding-agent|Build a Minimal Coding Agent]] is the smallest working version, with shell, read and edit tools, a trace and a saved session. [[agent-guardrails|Agent Guardrails]] covers input and output checks, tool permissions, approvals and limits. [[structured-output|Structured Output]] treats a model's answer as untrusted input to parse and validate. [[prompt-injection|Prompt Injection]] covers instructions hidden inside data. [[agent-budgets|Agent Budgets]] caps cost and tokens before a run starts.

## Evidence and context

Start with [[context-management|Context Management]] (or follow the [[paths/context-management-roadmap|Context Management roadmap]]) for prefix caching, prune-and-spill compaction, skills, and scoped memory. A fluent answer still needs real evidence behind it. [[Retrieval and Grounding]] checks evidence, claims and citations separately. [[State Context and Memory]] splits what is stored from what the model sees. [[session-vs-memory|Session vs Memory]] separates one conversation's history from facts kept across conversations, and [[agent-memory-architecture|Agent Memory Architecture]] covers episodic, semantic, and procedural stores plus consolidation and forgetting. [[context-rot-and-attention-dilution|Context Rot and Attention Dilution]] explains why long prompts lose accuracy before hitting the token limit. [[context-receipts-and-stable-prefixes|Context Receipts and Stable Prefixes]] shows how to keep provider prefix caches hot and fence receipt writes across compactions. [[context-compaction-and-retrieval|Context Compaction and Retrieval]] compares compaction strategies and retrieval ranking to keep long runs inside the effective budget. [[semantic-caching|Semantic Caching]] compares reusing work with reusing answers.
- [[ai-infra/llm-knowledge-bases|LLM Knowledge Bases and Second Brains]]: Git-backed `raw/` vs `wiki/` Markdown vaults compiled, queried, and linted by agents.

## Keeping runs alive

A queue makes delivery durable, but it doesn't make side effects safe. [[Durable Runs]] covers leases, fencing and tool calls with unknown outcomes. [[long-lived-agent-architecture|Long-Lived Agent Architecture]] covers durable mailboxes, item/task/dispatch worker verification, and reconciliation loops. [[temporal-agent-workflows|Temporal Agent Workflows]] puts the loop inside durable orchestration. [[Multi-tenant Agent Runtime]] covers admission and fairness when many customers share one platform. [[Agent Infrastructure Gotchas]] lists the mistakes that show up most. Follow the full [[paths/durable-long-running-agents|Durable and Long-Running Agents roadmap]] to build this stack in stages.

## Long coding runs

[[long-running-harness|Long-Running Agent Harness]] adds planners, evaluators and acceptance contracts for multi-hour work. [[dynamic-workflows|Dynamic Agent Workflows]] lets an agent write a script that fans work out to subagents with clean contexts. [[agent-planning-and-replanning|Agent Planning and Replanning]] covers splitting tasks and revising plans. [[agent-search-and-reflection|Agent Search and Reflection]] covers trying several paths and learning from verified failures. [[agent-skills|Agent Skills]] keeps instruction files short. [[context-graphs|Context Graphs]] records why decisions were made. [[concurrent-session-writes|Concurrent Session Writes]] shows what breaks when two processes resume the same session.
- [[harness-decay-and-model-coupling|Harness Decay and Model Coupling]]: why old rules rot as models improve, how to ablate skills and audit session drift, and why post-training couples models to native tool schemas.

## Agents as a product

[[agent-run-api|Agent Run API]] creates runs idempotently and streams events by cursor. [[tool-engineering|Tool Engineering]] covers tool schemas, discovering tools, shaping outputs, and returning useful errors. [[tool-publishing|Tool Publishing]] turns an HTTP API into a reviewed tool. [[harness-adapters|Harness Adapters]] runs several harnesses behind one interface. [[usage-metering|Usage Metering]] enforces quotas and keeps billing apart from traces. [[browser-agents|Browser Agents]] covers how agents read web pages and verify their actions. [[phone-agents|Phone Agents on Android]] drives any app on a hidden virtual screen.

## Working with many agents

- [[always-on-agents|Always-On Agents]] keep working after you close the laptop.
- [[persistent-agents|Persistent Agents]] pursue a goal across many runs, schedule themselves and learn from feedback.
- [[router-worker-agents|Router and Worker Agents]] splits one agent into a router that talks to people and workers that run tasks in parallel.
- [[deterministic-agent-orchestration|Deterministic Agent Orchestration]]: why agent-over-agent supervision breaks at high PR volume, and when to put typed workflow engines in charge of scheduling, retries, and merge queues.
- [[delegating-to-agents|Delegating to Agents]] is about trusting agents to run unattended.
- [[software-factory|Software Factory]] turns tickets into merged code, with a runnable four-role blueprint in [[software-factory-worked-example|Minimal Software Factory (Worked Example)]] and a full path in [[paths/ci-verification-and-software-factories|CI, Verification and Software Factories roadmap]].
- [[agent-team-setup|Coding Agents Across a Team]] shows one small team's shared setup: a leader agent per person, an agent mailbox and risk-based review.
- [[mixed-model-agent-teams|Mixed-Model Agent Teams]] gives agents from different model families fixed roles, a shared charter and complete handoff briefs.
- [[parallel-agent-patterns|Parallel Agent Patterns]] compares hillclimb, arena, swarm and interrogate, four ways to put several agents on one job.
- [[self-tuning-agents|Self-Tuning Agents]] pairs a runner with a background agent that rewrites its triggers, skills and memory.
- [[self-improving-agent-loops|Self-Improving Agent Loops]] pairs a worker, a separate checker with a truth map, and a weekly improver to turn repeated corrections into tested skill edits.
- [[working-with-coding-agents|Working with Coding Agents]] covers daily habits: ask for outcomes and ask for proof.
- [[design-md|DESIGN.md]] gives an agent a markdown design system so the UI it builds stays consistent.
- [[agent-terminals|Terminals for Coding Agents]] keeps CLI agents running after the window closes and lets one agent start another.
- [[coding-agent-environments|Coding Agent Dev Environments]]: neutral trade-offs across CLI, IDE, multiplexers, and cloud or self-hosted remote runtimes.
- [[coding-agent-workflows|Coding Agent Workflows]]: plan-then-execute, Git worktrees, cross-family review loops, structured handoffs, and controlling subagent burn.
- [[coding-agent-setup-and-permissions|Coding Agent Setup, Config, and Permissions]]: `AGENTS.md` routers, helper scripts, concurrency caps, pre-tool hooks, and read-only DB roles.
- [[chief-of-staff-agent|Chief-of-Staff Agent]] is one long-running session that hands all work to fresh subagents and keeps its memory in a dated wiki.

## Measuring

Start with the [[paths/agent-evals|Agent Evals Roadmap]] for an ordered path from trace reading to CI gates and online monitoring. [[error-analysis|Error Analysis]] reads real traces to find what to check. [[Evaluation]] scores a fixed set of tasks. [[comparing-eval-scores|Comparing Eval Scores]] reports rates with intervals and compares versions on the same cases. [[llm-judges|LLM Judges]] covers grading with a model and pass^k. [[testing-agents-and-harnesses|Testing Agents and Harnesses]] covers what to grade in a tool-using run and how to test the loop with a stub model. [[agent-eval-coverage|Agent Eval Coverage]] lists the failures a single accuracy score misses. [[agent-scenario-evals|Multi-Tool Scenario Evals]] checks a flight-booking task step by step. [[agent-benchmarks-and-replay|Agent Benchmarks and Replay]] covers replaying recorded runs and reading public benchmarks. [[switching-agent-models|Switching to a Weaker Model]] tests the model and harness together when you change models. [[worked-tool-agent-eval|Worked Example: Tool-Using Agent Eval]] walks through one dataset, grader, and 3-run diff end to end. [[eval-harness|Eval Harness]] reruns that set on every change and reports what got fixed and what broke, and [[eval-driven-hillclimbing|Eval-Driven Hill-Climbing]] improves prompts and skills with a held-out split. [[LLM Observability]], [[agent-tracing-architecture|Agent Tracing Architecture]], and [[agent-trace-ingestion-sampling-and-debugging|Agent Trace Ingestion, Sampling, and Debugging]] put cost and outcome on one trace, [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]] feeds OTel traces into datasets and online monitors, and [[web-search-and-retrieval-evals|Web Search and Retrieval Evals]] grades search tools on cost per resolved task. [[evals-as-indexes|Evals as Indexes]] stores eval labels next to traces so a search agent can filter by behavior. [[ML Systems]] covers model serving, and [[Engineering Practice]] covers review and testing.

## Key trade-offs

- **Workflow vs agent**: start with the workflow; switch only when code can't express the next choice.
- **Queue vs run state**: the queue delivers the work; the run record decides whether an effect already happened.
- **Model vs harness**: when a swap lowers scores, test both before blaming the model ([[switching-agent-models|Switching to a Weaker Model]]).

## The wider field

One public map of the field ([Jerry_fsy on X](https://x.com/Jerry_fsy/status/2108912685220069739)) lists: the agent loop and sessions, context and state, task queues with backpressure, orchestration of subtasks, durable execution with replay, retries and idempotency, leases and replication, sandboxes, tools and MCP, permissions and audit, observability, and evaluation. Most have a page here or under [[distributed-systems/index|Distributed Systems]].

For a full component blueprint from prototype to production, see [[ai-engineering-reference-stack|AI Engineering Reference Stack]]. For the full staged learning path from tokens and serving to agents, follow [[paths/ml-and-ai-infra|ML and AI Infra Roadmap]]. For the backend behind trace and eval platforms (ingest, ClickHouse, workflow pipelines, scoring), follow the [[agent-infra-engineering/index|Agent Infra Engineering]] track.

## Sources
- [ReAct](https://arxiv.org/abs/2210.03629)
- [Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401)
- [BEIR](https://arxiv.org/abs/2104.08663)
- [Lost in the Middle](https://arxiv.org/abs/2307.03172)
- [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework)
- [Kubernetes controllers](https://kubernetes.io/docs/concepts/architecture/controller/)
- [OCI runtime spec](https://github.com/opencontainers/runtime-spec)
- [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai)
- [Site Reliability Engineering: Handling Overload](https://sre.google/sre-book/handling-overload/)
- [Agent infrastructure skill map](https://x.com/Jerry_fsy/status/2108912685220069739)
