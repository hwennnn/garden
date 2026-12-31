---
title: AI Engineering Reference Stack
description: A practical reference stack for building and scaling production AI systems, from a single-machine prototype to a compound multi-component architecture.
tags: [ai-infra, ml-systems]
date: 2026-12-24
---

An **AI engineering reference stack** is the set of components around a language model that turns raw text generation into a reliable product. Calling a model API alone is easy; making it accurate, fast, safe, and affordable for real users is the hard part.

Picture a simple customer-support bot that checks order status and drafts a refund reply. A raw model does not know your customer's order, might invent a refund policy, could return broken JSON that crashes your backend, and might silently get worse after a prompt edit. Fixing those four problems takes a retriever, a validator, a loop with guardrails, and an evaluation suite.

Modern AI apps are **compound AI systems**: a model paired with search indexes, deterministic code checks, tools, caches, and tests ([Stanford CS329Z](https://cs329z.stanford.edu/)). Build each layer from scratch once before adopting a heavy framework so you know what the framework hides ([CS329Z readings and labs](https://x.com/Phoenixyin13/status/2096467847807479904)).

```mermaid
flowchart TB
  App[Client / API Gateway] --> Route[Model Router & Prompt Cache]
  Route --> Loop[Agent Harness / Durable Workflow]
  Loop --> Ret[Hybrid Retrieval + Reranker]
  Loop --> Valid[Schema Validator & Tool Sandbox]
  Route --> Serve[Hosted API or Self-Hosted vLLM / SGLang]
  Loop --> Obs[OTLP Traces & Eval Harness]
  Obs -. regressions & fixes .-> Loop
```

## Six layers in plain words

- **Model router and serving:** picks which model handles a request (fast cheap model for simple tasks, stronger model for hard ones) and calls either a hosted API or a self-hosted GPU server like [[production-serving|vLLM or SGLang]].
- **Schema validator and sandbox:** checks that the model's output matches an exact data structure (such as a JSON schema) before your code runs it, and executes any generated code or shell commands inside an isolated [[sandbox-runtime-comparison|sandbox]] with [[agent-credential-brokering|short-lived credentials]].
- **Hybrid retrieval (RAG):** **Retrieval-Augmented Generation (RAG)** looks up relevant passages from your own documents before the model answers. Combining **BM25** (exact keyword search) with **vector search** (meaning-based search) and a **reranker** (a second model that scores the top results) catches both exact IDs and paraphrased questions ([[retrieval-and-grounding|Retrieval and Grounding]], [[web-crawling-and-search/hybrid-search-and-reranking|Hybrid Search and Reranking]]).
- **Agent harness and durable workflow:** the loop that feeds tool results back to the model, caps steps and spend, and saves checkpoints so a server crash does not lose progress ([[durable-runs|Durable Runs]]).
- **Caching:** a **prompt cache** reuses the model's work on an identical starting prefix (like a long system prompt), while a **semantic cache** reuses an earlier answer to a similar question ([[semantic-caching|Semantic Caching]]).
- **Observability and evals:** **OTLP (OpenTelemetry Protocol) traces** record every model call, tool call, latency, and token count, while an **eval harness** and [[trace-to-eval-pipeline|trace-to-eval pipeline]] turn production failures into repeatable regression tests ([[evaluation|Evaluation]]).

## Prototype stack vs production stack

Start simple and upgrade one layer at a time only when real measurements show a bottleneck ([simplified starter stack](https://x.com/suraj_sharma14/status/2083409890765336723); [agent infra skill map](https://x.com/Jerry_fsy/status/2108912685220069739)):

| Layer | Starter / Prototype | Production Reference Stack | Upgrade trigger |
|---|---|---|---|
| **Model & serving** | Single hosted API or local Ollama | Model router with fallback chain, prompt caching, or self-hosted [[production-serving|vLLM / SGLang]] | Latency SLOs, unit cost, or data-residency limits |
| **Structured output** | Prompted JSON | Schema-constrained decoding + Pydantic validation + bounded repair loop ([[structured-output|Structured Output]]) | Malformed tool arguments or broken parsers |
| **Retrieval (RAG)** | Local SQLite-vec / single vector index | Hybrid BM25 + vector search, metadata filters, cross-encoder reranking, citation checks | Missed exact terms, stale facts, or ungrounded answers |
| **Orchestration** | Async FastAPI loop with step caps | [[durable-runs|Durable runs]] / [[temporal-agent-workflows|Temporal]], queues, leases, and isolated sandboxes | Multi-minute tasks, tool side effects, or pod restarts |
| **Caching** | None | Stable-prefix [[llm-observability|prompt caching]]; tenant-scoped semantic cache only where safe | Repeated long system prompts or high token bills |
| **Observability & evals** | Local JSONL logs | OTLP traces, code assertions + calibrated judges, CI regression suites, cost per success | Silent regressions after prompt or model changes |

## Five engineering rules that save months

- **Fix the harness before training weights.** Improve prompts, context assembly, retrieval, and tool contracts before paying for [[model-adaptation|fine-tuning]] ([AI engineering checklist](https://x.com/divaagurlxw/status/2081385746100064349)).
- **Start with one strong agent.** Multi-agent setups add coordination bugs and error propagation; split into specialists only when one context window gets polluted or tools need separate permissions ([CS329Z syllabus](https://x.com/Xudong07452910/status/2095668162624618959)).
- **Budget tokens like cloud spend.** Enforce a pre-flight token budget across system instructions, tool schemas, and retrieved chunks so context overflow never silently drops rules ([agentic systems projects](https://x.com/suraj_sharma14/status/2115413286829298029); [[agent-budgets|Agent Budgets]]).
- **Track cost per successful task, not cost per token.** A cheaper model that retries three times often costs more and runs slower than a stronger model that succeeds once ([software factory cost levers](https://x.com/astaxie/status/2094037954180317186)).
- **Keep models and sandboxes swappable.** Put thin adapters around model APIs and tool sandboxes so you can switch providers or move to self-hosted GPUs without rewriting product code ([Agents API](https://openai.com/index/introducing-the-agents-api/); [applied AI engineering](https://x.com/vasuman/status/2074546951517773884)).

> [!important]
> Do not adopt a heavy stack on day one. Ship with one model API, strict schema validation, and a small eval suite; add hybrid retrieval, durable workflows, and self-hosted GPUs only when real traces show the bottleneck.

Related: [[paths/ml-and-ai-infra|ML and AI Infra Roadmap]], [[paths/agent-evals|Agent Evals Roadmap]], [[paths/durable-long-running-agents|Durable and Long-Running Agents Roadmap]], [[agent-harness|Agent Harness]], [[production-serving|Production Serving]], [[evaluation|Evaluation]].

## Sources

- [Stanford CS329Z: Engineering AI Agents](https://cs329z.stanford.edu/)
- [CS329Z required readings and build-from-scratch labs](https://x.com/Phoenixyin13/status/2096467847807479904)
- [CS329Z core problems: decomposition, data, evaluation](https://x.com/Xudong07452910/status/2095668162624618959)
- [Agent infrastructure skill map](https://x.com/Jerry_fsy/status/2108912685220069739)
- [AI engineering checklist across harness, context, and inference](https://x.com/divaagurlxw/status/2081385746100064349)
- [Agentic AI engineering projects](https://x.com/suraj_sharma14/status/2115413286829298029)
- [Simplified starter AI stack](https://x.com/suraj_sharma14/status/2083409890765336723)
- [How to become an applied AI engineer](https://x.com/vasuman/status/2074546951517773884)
- [Running a software factory efficiently at scale](https://x.com/astaxie/status/2094037954180317186)
- [OpenAI Agents API](https://openai.com/index/introducing-the-agents-api/)
