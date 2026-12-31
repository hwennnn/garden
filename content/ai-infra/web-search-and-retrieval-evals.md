---
title: Web Search and Retrieval Evals
description: How to evaluate web search APIs and agentic retrieval end to end, covering failure classes, cost per resolved task, Pareto frontiers, and retrieval benchmarks.
tags: [ai-infra, evals]
date: 2026-12-24
---

**Evaluating web search for an agent** means grading the entire stack (agent harness, model, search API and page extractor) on the final cited answer, rather than scoring raw search snippets in isolation. Unlike a human typing one query, an agent rewrites queries, follows links across turns, and recovers from noisy first results in ways a static snippet test cannot predict ([how to eval web search for AI](https://x.com/p0/status/2094547390909010051)).

**Concrete example.** Search API A might return cleaner top-3 snippets than API B on a single query, yet lose on end-to-end tasks because it strips pricing tables during page extraction while API B returns full Markdown that lets the agent answer accurately in two fewer turns. For building the underlying search and reranking stack itself, see [[web-crawling-and-search/hybrid-search-and-reranking|Hybrid Search and Reranking]].

```mermaid
flowchart LR
  Q[Production-like question] --> A[Fixed agent + model]
  A <--> S[Search + Extract tools]
  A --> Ans[Final cited answer]
  Ans --> J[Judge vs ground truth + 10% hand audit]
  J --> C[4 failure classes + cost per resolved task]
```

## Search, extract, or research API

Pick the right capability before comparing providers:

- **Search** discovers relevant pages and returns query-focused snippets for the context window.
- **Extract** (web fetch) reads the full content of a URL when snippets are not enough. Pair search with extract so the agent can go deeper when needed.
- **Research / Task APIs** accept a broad objective and output schema, run multi-step search and reading internally, and return a cited, structured answer.

## Designing the eval set and harness

Build roughly 100 verifiable questions drawn from real traffic, or anchor synthetic generation on hand-written examples. Mix three kinds of tasks: **multi-hop** questions that combine facts across pages, **fresh** questions whose answers cannot live in model weights, and **domain-specific** questions matching your actual traffic.

Be cautious with public benchmarks. Many answers have been crawled into both model training data and search indexes. For measuring embedding retrieval on agent-rewritten web queries specifically, [Q2D-Web](https://x.com/antoine_chaffin/status/2097783987028509073) provides 190M documents and 70k agent-reformulated queries.

When comparing search tools, hold everything else constant: same model, prompts, budget, and judge. Allow multiple search turns, cap total search spend rather than turn count, and configure each provider per its docs (for example, using API domain filters instead of `site:` operators, or passing an `objective` field when supported). Run each arm at least three times and evaluate **model × search** pairs together, since pairing a cheap model with expensive search, or the reverse, rarely lands on the frontier.

## Four failure classes

Hand-check at least 10% of judge verdicts (both passes and failures) and sort errors into four buckets ([how to eval web search for AI](https://x.com/p0/status/2094547390909010051)):

| Failure class | What happened | Who owns the fix |
|---|---|---|
| No search call | Agent answered from memory without calling the tool | Prompt or model |
| Provider error | Timeout, 5xx, or rate limit under eval load | Infra / rate limits |
| Retrieval miss | Reasonable query returned wrong or stale results | Search provider / config |
| Synthesis failure | Right evidence was in context, but the model answered wrong | Model or grounding prompt |

Only retrieval misses and provider errors directly reflect the search API.

## Cost per resolved task and Pareto frontiers

A cheap search API that returns low-density snippets can cost more overall because the agent makes extra hops and pays for more LLM input tokens on every turn. Measure total end-to-end economics:

```text
cost per resolved task = (search + extract + model token charges) / resolved tasks
```

Track total tool calls, tokens per task, and p50/p95/p99 end-to-end latency rather than proxy metrics like snippet length. Plot accuracy against cost and accuracy against latency to find the **Pareto frontier**, meaning the configurations where nothing cheaper or faster scores higher.

With about 100 questions, a 1–2 point gap is usually noise. Compute bootstrap confidence intervals, call overlapping intervals a tie, stamp the run date (search indexes and pricing drift), and record exact provider modes and parameters ([[comparing-eval-scores|Comparing Eval Scores]]).

> [!important]
> Grade the full agent-plus-search stack on cost per resolved task, and separate retrieval misses from synthesis failures before blaming a search provider.

Related: [[retrieval-and-grounding|Retrieval and Grounding]], [[evaluation|Evaluation]], [[comparing-eval-scores|Comparing Eval Scores]], [[agent-eval-coverage|Agent Eval Coverage]].

## Sources

- [How to eval web search for AI](https://x.com/p0/status/2094547390909010051)
- [Q2D-Web benchmark](https://x.com/antoine_chaffin/status/2097783987028509073)
