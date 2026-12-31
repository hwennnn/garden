---
title: Paths
description: "Roadmaps that order every topic page into a study path for one specialty."
tags: [hub, roadmap]
date: 2026-12-24
---

A path is an ordered checklist for getting good at one specialty. Each step links to a topic page with one line on why it matters, so you can work through it top to bottom and tick items off.

Every path starts with the same groundwork—operating systems, networking, and databases—then branches into its own core and advanced topics. A page can show up in more than one path.

```mermaid
flowchart LR
  F[OS, networking, databases] --> B[Backend]
  F --> FE[Frontend]
  F --> D[Databases and Storage]
  F --> I[Infrastructure and Platform]
  F --> M[ML and AI Infra]
  F --> CS[CS Fundamentals]
  F --> T[Trading Systems]
  F --> W[Web Crawling and Search]
  D --> S[Storage Engineering track]
  M --> AH[Agent Infra & Harnesses]
  AH --> CM[Context Management]
  CM --> EV[Agent Evals]
  EV --> DA[Durable Agents]
  DA --> CA[Working with Coding Agents]
  CA --> CI[CI, Verification & Factories]
  M --> KB[LLM Knowledge Bases]
  M --> A[Agent Infra Engineering track]
  F --> ST[Startups and Indie Hacking]
  C[Career and Interviews] --> CS
```

## Agent engineering roadmaps (suggested order)

Work through these area roadmaps in order if you are building production AI agents from scratch:

1. [[paths/agent-infra-roadmap|Agent Infrastructure and Harnesses]]: start here to build the core tool loop, permissions, budgets, control planes, and cloud runtime.
2. [[paths/context-management-roadmap|Context Management]]: next, control what enters the model window with KV-cache prefix layout, skills, prune-and-spill compaction, and scoped memory.
3. [[paths/agent-evals|Agent Evals]]: measure whether prompt, tool, or model changes actually improve accuracy before scaling out.
4. [[paths/durable-long-running-agents|Durable and Long-Running Agents]]: keep multi-hour runs alive across crashes, isolated sandboxes, credential brokering, and governance.
5. [[paths/coding-agents-and-environments|Working with Coding Agents]]: set up dev environments, repo routers, permissions, Git worktrees, cross-family review, and remote execution.
6. [[paths/ci-verification-and-software-factories|CI, Verification and Software Factories]]: combine fast CI, proof-based checks, AI code review, and parallel agent teams to ship reliable PRs automatically.
7. [[paths/web-crawling-and-search|Web Crawling, Scraping and Search]]: build high-throughput web ingestion, headless browser rendering, and hybrid search behind retrieval-heavy agents.
8. [[paths/llm-knowledge-bases|LLM Knowledge Bases]]: build Git-backed `raw/` vs `wiki/` Markdown vaults with daily agent loops and periodic wiki linting.

## Core engineering roadmaps

- [[paths/systems|Systems and Backend]]: a 7-stage zero-to-advanced path with hands-on projects across OS, SQL, storage internals, backend, distributed systems, and ops.
- [[paths/backend-engineering|Backend Engineering]]: APIs, queues, caches, and keeping several services correct together.
- [[paths/frontend-engineering|Frontend Engineering]]: component state, the web, HTTP, and the API side a browser client depends on.
- [[paths/databases-and-storage|Databases and Storage]]: SQL, engine internals, durability, and distributed stores.
- [[paths/infrastructure-and-platform|Infrastructure and Platform]]: Linux, networking, Kubernetes, observability, and coordination.
- [[paths/cs-fundamentals-and-languages|CS Fundamentals and Languages]]: algorithms, data structures, Python, and C++.
- [[paths/trading-systems|Trading Systems]]: probability, estimation, market data, orders, and backtesting.
- [[paths/ml-and-ai-infra|ML and AI Infra]]: staged path from tokens, prompting, RAG, and agents to evals, fine-tuning, GPU serving, and a production reference stack.
- [[paths/startups-and-indie-hacking|Startups and Indie Hacking]]: finding problems, validating demand, pricing, distribution, building fast with AI, services-to-product, and unit economics.
- [[paths/career-and-interviews|Career and Interviews]]: sourcing roles, resumes, outreach, technical loops, offers, and engineering growth.

## Longer tracks

Two specialties also have a full step-by-step track with exercises. The matching roadmap links to them.

- [[storage-engineering/index|Storage Engineering]]: layout, devices, replication, and debugging storage.
- [[agent-infra-engineering/index|Agent Infra Engineering]]: trace ingestion to eval pipelines and learning loops.