---
title: ML and AI Infra Roadmap
description: A staged learning path from language-model fundamentals to prompting, RAG, agents, evals, fine-tuning, GPU inference serving, and a production AI reference stack.
tags: [roadmap, ml-systems, ai-infra]
date: 2026-12-24
---

This roadmap takes you from zero to shipping production AI systems. Work through the stages in order: start with how models turn text into tokens and probabilities, build reliable apps and agents on top, verify them with evals, and finish with GPU serving, cost control, and the full reference stack.

```mermaid
flowchart LR
  S0[0: Model Basics] --> S1[1: Prompting & Schemas]
  S1 --> S2[2: RAG & Caching]
  S2 --> S3[3: Tools & Agents]
  S3 --> S4[4: Evals]
  S4 --> S5[5: Fine-Tuning]
  S5 --> S6[6: Serving & GPUs]
  S6 --> S7[7: Cost & Reference Stack]
```

## Stage 0: Prerequisites and model foundations

**What to learn:** Start from basic programming and math prerequisites—calling HTTP APIs with JSON in Python, working with vectors and dot products, and basic probability—before learning how language models turn text into tokens, embeddings, attention scores, and sampled next words.

**Prerequisites check (start here if new to backend or ML):**
- Comfortable writing small Python scripts, using the command line, and calling an HTTP JSON API (see [[backend/rest-apis|REST APIs]] and [[python/index|Python]] if you want a refresher).
- Basic vectors, matrices, and probability rules (covered in the first two readings below).

**Read in order:**
- [ ] [[ml-systems/math-foundations|Math Foundations]]: vectors, matrix shapes, dot products, nonlinearity, and gradients
- [ ] [[quant/probability|Probability]]: distributions, expectation, and reasoning about random sampling
- [ ] [[python/global-interpreter-lock-(GIL)|Global Interpreter Lock (GIL)]]: why Python ML code uses separate processes or C/CUDA kernels
- [ ] [[ml-systems/tokens-and-embeddings|Tokens and Embeddings]]: splitting text into subword tokens (BPE), embedding lookup tables, softmax probabilities, and temperature / top-p sampling
- [ ] [[ml-systems/attention|Attention]]: how each token looks up earlier tokens and why long prompts get expensive
- [ ] [[ml-systems/transformers|Transformers]]: how attention and feed-forward blocks stack into a language model
- [ ] [[ml-systems/reading-systems-papers|Reading Systems Papers]]: how to read research papers and systems benchmarks without getting lost in notation

**Hands-on project:** Run a small Python script that encodes a paragraph with a BPE tokenizer, inspects the token count, and implements greedy, temperature, top-$k$, and top-$p$ sampling from scratch on a vector of logits (raw model scores).

**You're done when:** You can explain why doubling prompt length quadruples attention work during prefill, compute softmax probabilities by hand at $T=0.5$ vs $T=1.5$, and run your own sampler on real logits.

## Stage 1: Prompting, structured output, and safety

**What to learn:** Writing clear task instructions, forcing models to emit valid machine-readable JSON with schema validation and bounded repair loops, and defending against untrusted input.

**Read in order:**
- [ ] [[ai-infra/prompting-techniques|Prompting Techniques]]: sharpening specifications and reducing ambiguity
- [ ] [[ai-infra/structured-output|Structured Output]]: schema checks, bounded repair loops, and decision models
- [ ] [[ai-infra/prompt-injection|Prompt Injection]]: separating trusted instructions from untrusted data

**Hands-on project:** Build a strict Pydantic tool router that forces an LLM to emit typed JSON tool calls, validates every argument against a schema, and retries once with the validation error trace before failing cleanly.

**You're done when:** Feeding 50 messy user inputs and 10 prompt-injection attempts into your router yields zero unvalidated tool executions and clean error reasons on malformed outputs.

## Stage 2: Retrieval (RAG), grounding, and caching

**What to learn:** Answering questions from private or changing data using chunking, hybrid BM25 + vector search, reranking, citation checks, and understanding when prompt caching beats semantic caching.

**Read in order:**
- [ ] [[ai-infra/retrieval-and-grounding|Retrieval and Grounding]]: chunking, hybrid retrieval, grounding checks, and failure diagnosis
- [ ] [[ai-infra/semantic-caching|Semantic Caching]]: prompt prefix caching vs semantic answer caching and tenant scoping
- [ ] [[web-crawling-and-search/hybrid-search-and-reranking|Hybrid Search and Reranking]]: combining BM25, vector search, and rerankers (for building crawlers and search engines from scratch, see [[paths/web-crawling-and-search|Web Crawling, Scraping and Search Roadmap]])
- [ ] [[ai-infra/web-search-and-retrieval-evals|Web Search and Retrieval Evals]]: grading retrieval and search tools end to end

**Hands-on project:** Build a small grounded QA service over 200+ technical documents using hybrid keyword + vector search (for example SQLite-vec + FTS5) with a reranker, inline source links, and a tenant-scoped cache key.

**You're done when:** Every answer links the exact supporting passage, unanswerable questions abstain instead of hallucinating, and you can measure whether a miss came from retrieval or generation.

## Stage 3: Tool use, harnesses, and autonomous agents

**What to learn:** Building an agent loop from scratch before reaching for frameworks, managing context budgets and external memory, publishing and authorizing tools (MCP), and keeping long-running agents alive across crashes.

**Read in order:**
- [ ] [[ai-infra/index|AI Infra]]: overview of agent runtime concepts
- [ ] [[ai-infra/agent-harness|Agent Harness]]: the model-and-tool loop
- [ ] [[ai-infra/minimal-coding-agent|Minimal Coding Agent]]: building a small working loop end to end
- [ ] [[ai-infra/harness-adapters|Harness Adapters]]: plugging different models into one loop
- [ ] [[ai-infra/tool-publishing|Tool Publishing]]: designing reliable tool contracts
- [ ] [[security/mcp-authorization|MCP Authorization]]: authorizing remote tool servers
- [ ] [[ai-infra/state-context-and-memory|State Context and Memory]]: separating working context from durable state
- [ ] [[ai-infra/context-compaction-and-retrieval|Context Compaction and Retrieval]]: keeping long sessions inside token limits
- [ ] [[ai-infra/context-graphs|Context Graphs]]: structured decision history
- [ ] [[ai-infra/agent-skills|Agent Skills]]: packaged instructions loaded on demand
- [ ] [[ai-infra/agent-guardrails|Agent Guardrails]]: input, output, tool, and step checks
- [ ] [[ai-infra/agent-run-api|Agent Run API]]: starting, streaming, and cancelling runs
- [ ] [[ai-infra/durable-runs|Durable Runs]]: crash recovery, leases, and idempotency
- [ ] [[ai-infra/temporal-agent-workflows|Temporal Agent Workflows]]: engine-backed durable agent loops
- [ ] [[ai-infra/long-running-harness|Long-Running Agent Harness]]: multi-hour plans, contracts, and evaluators
- [ ] [[ai-infra/always-on-agents|Always-On Agents]]: event-driven loops and sleepable machines
- [ ] [[ai-infra/persistent-agents|Persistent Agents]]: goal-oriented agents that improve over time
- [ ] [[ai-infra/concurrent-session-writes|Concurrent Session Writes]]: preventing forked session history
- [ ] [[ai-infra/autonomy-ladder|Autonomy Ladder]]: matching autonomy to risk
- [ ] [[ai-infra/delegating-to-agents|Delegating to Agents]]: scoping tasks for agents
- [ ] [[ai-infra/working-with-coding-agents|Working with Coding Agents]]: day-to-day workflows
- [ ] [[ai-infra/deliberate-learning-with-agents|Deliberate Learning with Agents]]: turning agent sessions into lasting mastery
- [ ] [[ai-infra/software-factory|Software Factory]]: coordinating multiple agents on a codebase
- [ ] [[engineering-practice/agent-friendly-codebase|Agent-Friendly Codebase]]: making repos verifiable by agents
- [ ] For deeper coverage of microVM sandboxes, browser fleets, short-lived credentials, and local agent governance, continue with the [[paths/durable-long-running-agents|Durable and Long-Running Agents Roadmap]]

**Hands-on project:** Build an async agent orchestrator (FastAPI + `asyncio`) from scratch with no framework first, handling 100+ concurrent tasks with non-blocking tool calls and a dynamic context-budget assembler; then rebuild the same agent with a framework such as DSPy to see what the abstraction hides.

**You're done when:** Your orchestrator handles 100 concurrent mock-tool runs without blocking the event loop, never overflows its context budget, and survives a simulated tool timeout without duplicating side effects.

## Stage 4: Evals and error analysis

**What to learn:** Knowing whether an AI system actually works using deterministic code assertions first, calibrated LLM judges second, statistical error bars, `pass@k` vs `pass^k`, and systematic error analysis.

**Read in order:**
- [ ] [[ai-infra/evaluation|Evaluation]]: code assertions, judges, pass@k vs pass^k, and regression sets
- [ ] [[ai-infra/eval-harness|Eval Harness]]: running repeatable benchmarks in CI
- [ ] [[ai-infra/llm-judges|LLM Judges]]: calibrating rubric-based model graders
- [ ] [[ai-infra/error-analysis|Error Analysis]]: reading traces to classify failure modes
- [ ] [[ai-infra/comparing-eval-scores|Comparing Eval Scores]]: confidence intervals, paired tests, and detection floors
- [ ] [[ai-infra/testing-agents-and-harnesses|Testing Agents and Harnesses]]: grading tool loops and trajectories
- [ ] [[ai-infra/agent-eval-coverage|Agent Eval Coverage]]: checking sandboxes, broken tools, and cost
- [ ] [[ai-infra/agent-scenario-evals|Multi-Tool Scenario Evals]]: end-to-end multi-step scenarios
- [ ] [[ai-infra/switching-agent-models|Switching to a Weaker Model]]: measuring harness sensitivity across models
- [ ] [[ai-infra/worked-tool-agent-eval|Worked Example: Tool-Using Agent Eval]]: complete dataset, code grader, judge prompt, and 3-run diff
- [ ] [[ai-infra/eval-driven-hillclimbing|Eval-Driven Hill-Climbing]]: improving prompts and skills with a held-out split
- [ ] [[ai-infra/trace-to-eval-pipeline|Trace-to-Eval Pipeline]]: turning OpenTelemetry GenAI spans into regression datasets (for a dedicated eval track, see the [[paths/agent-evals|Agent Evals Roadmap]])

**Hands-on project:** Take your Stage 3 agent, assemble 40 real test cases (including edge cases and failing tool responses), write deterministic assertions plus one calibrated LLM judge, and run a paired comparison before and after a prompt or model change.

**You're done when:** Your eval suite runs in one command, reports confidence intervals and both `pass@k` and `pass^k`, and catches a deliberately introduced regression before merge.

## Stage 5: Fine-tuning and model adaptation

**What to learn:** Deciding when prompting and RAG are enough versus when to train LoRA adapters, full fine-tunes, or distilled smaller models, and closing self-improvement loops safely.

**Read in order:**
- [ ] [[ml-systems/model-adaptation|Model Adaptation]]: ICL vs RAG vs LoRA fine-tuning vs distillation
- [ ] [[ai-infra/self-tuning-agents|Self-Tuning Agents]]: optimizing prompts and configs against evals
- [ ] [[ai-infra/self-improving-agent-loops|Self-Improving Agent Loops]]: worker, checker, and blind A/B skill testing

**Hands-on project:** Curate 500 verified input-output examples from your Stage 4 passing traces and fine-tune a small open-weight model with LoRA, then evaluate it on the exact same held-out benchmark against the prompted baseline.

**You're done when:** You have a side-by-side table comparing quality, latency, and cost per 1,000 requests across prompted large model, RAG, and LoRA-adapted small model.

## Stage 6: Serving, KV cache, quantization, and GPU inference infra

**What to learn:** Why prefill is compute-bound while decode is memory-bandwidth-bound, how PagedAttention and continuous batching maximize GPU utilization, how quantization and prefix reuse cut cost, and how to run vLLM, SGLang, or TensorRT-LLM under load.

**Read in order:**
- [ ] [[ml-systems/index|ML Systems]]: hub overview and from-scratch systems projects
- [ ] [[ml-systems/gpu-systems|GPU Systems]]: arithmetic intensity, roofline model, and VRAM limits
- [ ] [[ml-systems/inference-flops|Counting Inference FLOPs]]: matrix multiplications in prefill and decode
- [ ] [[ml-systems/prefill-and-decode|Prefill and Decode Performance]]: arithmetic intensity and changing workloads
- [ ] [[ml-systems/kv-cache|KV Cache]]: memory sizing, PagedAttention, and GQA/MQA
- [ ] [[ml-systems/inference-scheduling|Inference Scheduling]]: continuous batching and speculative decoding
- [ ] [[ml-systems/prefix-reuse-and-chunked-prefill|Prefix Reuse and Chunked Prefill]]: RadixAttention and preventing prefill stalls
- [ ] [[ml-systems/quantization|Quantization]]: FP8, INT8, INT4, AWQ/GPTQ, and outlier sensitivity
- [ ] [[ml-systems/tensor-parallelism|Tensor Parallelism]]: sharding layers across multiple GPUs
- [ ] [[ml-systems/mixture-of-experts|Mixture of Experts]]: sparse routing and communication bottlenecks
- [ ] [[ml-systems/vllm|vLLM Architecture]]: processes, token-budget scheduling, and cache management
- [ ] [[ml-systems/production-serving|Production Serving]]: TTFT, TBT, vLLM/SGLang/TensorRT-LLM, and load testing
- [ ] [[ml-systems/inference-routing-and-latency|Inference Routing, Parallel Generation, and Latency]]: model routing/cascades, speculative decoding, disaggregated prefill/decode, and multi-turn TTFT compounding
- [ ] [[distributed-systems/feature-and-model-serving|Feature and Model Serving]]: model serving behind a production API

**Hands-on project:** Serve an open-weight model with vLLM or SGLang on a GPU, instrument TTFT, inter-token latency (TBT), and KV-cache utilization in Prometheus/Grafana, and benchmark FP16 vs FP8/INT4 quantization under increasing concurrency.

**You're done when:** You have a repeatable load-test report showing p50/p95 TTFT, TBT, and tokens/sec across concurrency levels, plus the exact accuracy delta of your quantized weights on your Stage 4 evals.

## Stage 7: Cost, latency, multi-tenant ops, and reference stack

**What to learn:** Tracing every request end to end, attributing cost per successful task, capping tenant budgets, operating multi-tenant runtimes safely, and choosing the right reference stack for your scale.

**Read in order:**
- [ ] [[ai-infra/llm-observability|LLM Observability]]: single traces, prompt-cache breakpoints, and fleet cost levers
- [ ] [[ai-infra/agent-budgets|Agent Budgets]]: reserving context and spend bounds up front
- [ ] [[ai-infra/usage-metering|Usage Metering]]: attributing token and tool spend per tenant
- [ ] [[ai-infra/multi-tenant-agent-runtime|Multi-tenant Agent Runtime]]: admission control, placement, and quality vs uptime
- [ ] [[ai-infra/agent-infrastructure-gotchas|Agent Infrastructure Gotchas]]: common runtime failure modes
- [ ] [[ai-infra/ai-engineering-reference-stack|AI Engineering Reference Stack]]: prototype vs production stack and upgrade triggers
- [ ] [[agent-infra-engineering/index|Agent Infra Engineering]]: deeper backend track from OTLP trace ingestion to ClickHouse and learning loops

**Hands-on project:** Put your end-to-end service behind a budget-enforcing API gateway with prompt-cache-friendly prefixes, OTLP trace export, and a dashboard reporting cost per successful task alongside p95 latency.

**You're done when:** You can trace any failed request from HTTP entry through retrieval, model calls, and tool outputs, explain your cost per successful task, and know which single bottleneck to optimize next.
