---
title: Hybrid Search and Reranking
description: Combining BM25 keyword search and dense vector search with Reciprocal Rank Fusion, refining top candidates with cross-encoder rerankers, and evaluating web retrieval.
tags: [search, ai-infra]
date: 2026-12-24
---

**Hybrid search** runs keyword search (**BM25**) and meaning-based **vector search** in parallel, merges their two ranked lists into one, and optionally passes the top candidates through a slower, smarter **reranker** model to get the final order.

**Concrete example.** If a user searches for error code `ERR_TLS_CERT_ALTNAME_INVALID`, keyword search finds the exact match while vector search may miss it. If they search *"why is my browser saying the site's security certificate doesn't match"*, vector search finds the right guide even without the exact code. Hybrid search combines both so neither query fails. For evaluating end-to-end web search inside an AI agent, see [[ai-infra/web-search-and-retrieval-evals|Web Search and Retrieval Evals]].

## Two-stage retrieval pipeline

```mermaid
flowchart LR
  Q[User Query] --> BM25[BM25 Keyword Search: top 100]
  Q --> Vec[Vector Search: top 100]
  BM25 --> RRF[Reciprocal Rank Fusion]
  Vec --> RRF
  RRF --> Short[Top 50-100 Candidates]
  Short --> CE[Cross-Encoder Reranker]
  CE --> Out[Final Top 10]
```

1. **First stage (recall)**: retrieve the top 100–200 candidates from BM25 and the top 100–200 from your vector index in parallel (typically 10–30 ms).
2. **Fusion**: combine the two ranked lists into one unified shortlist.
3. **Second stage (precision)**: score the top 20–100 fused passages with a slower cross-encoder reranker (typically 20–60 ms on GPU) and return the final top 10.

## Reciprocal Rank Fusion (RRF)

Raw BM25 scores (unbounded, e.g., 0 to 40) and cosine similarities (bounded in $[-1, 1]$) live on incompatible scales, so linear score blending breaks whenever a query's score distribution shifts.

**Reciprocal Rank Fusion** (Cormack, Clarke, and Buettcher, SIGIR 2009) ignores raw scores and fuses by **rank position** alone:

$$\text{RRF}(d) = \sum_{r \in R} \frac{1}{k + \text{rank}_r(d)}$$

With the standard constant $k = 60$, a document ranked #1 by both BM25 and vector search scores $\frac{1}{61} + \frac{1}{61} \approx 0.0328$, beating a document ranked #1 by only one retriever ($\frac{1}{61} \approx 0.0164$). Because $k = 60$ dampens top-rank spikes, a single noisy rank-1 outlier cannot easily crowd out a document both retrievers agree on.

```python
from collections import defaultdict

def rrf_fuse(ranked_lists: list[list[str]], k: int = 60) -> list[tuple[str, float]]:
    scores: dict[str, float] = defaultdict(float)
    for docs in ranked_lists:
        for rank, doc_id in enumerate(docs, start=1):
            scores[doc_id] += 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda x: x[1], reverse=True)
```

## Bi-encoders vs cross-encoder rerankers

| Scorer | How it encodes | Latency per 100 pairs | Role |
|---|---|---|---|
| Bi-encoder (vector index) | Encodes query and doc separately | < 5 ms (pre-indexed) | First-stage recall across millions/billions |
| Cross-encoder reranker | Runs full transformer attention over `[query, doc]` together | ~20–60 ms (batched on GPU) | Second-stage precision on top 20–100 |

Because a cross-encoder attends across query and passage tokens simultaneously, it catches negations, exact numeric constraints, and multi-part conditions that separate embeddings blur together.

## Evaluating web search retrieval

Measure retrieval separately from any downstream answer generator so you know whether a miss came from search or synthesis (see [[ai-infra/retrieval-and-grounding|Retrieval and Grounding]]):

- **Recall@k and Hit@k**: did the relevant documents reach the first-stage shortlist?
- **MRR and nDCG@10**: did the fusion and reranker put the best documents at the top?
- **Freshness and latency (p95/p99)**: web queries degrade fast when stale pages outrank updated ones or tail latency crosses 100–200 ms.
- **Agentic query workloads**: agents rewrite user questions into multiple sub-queries and read snippets rather than clicking links. Benchmarks like [Q2D-Web](https://x.com/antoine_chaffin/status/2097783987028509073) (190M documents and 70k agent-rewritten queries) and [Parallel's guide to evaluating web search for AI](https://x.com/p0/status/2094547390909010051) focus on snippet usefulness, factual coverage, and multi-hop query quality.

> [!important]
> Start with BM25 + dense vectors + RRF ($k = 60$) before tuning learned fusion weights. RRF needs zero training data, survives score-distribution shifts, and gives you a strong baseline to beat.

Related: [[keyword-search-and-bm25|Keyword Search and BM25]], [[billion-scale-vector-search|Billion-Scale Vector Search]], [[ai-infra/retrieval-and-grounding|Retrieval and Grounding]].

## Sources

- [Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods (Cormack, Clarke & Buettcher, SIGIR 2009)](https://research.google/pubs/reciprocal-rank-fusion-outperforms-condorcet-and-individual-rank-learning-methods/)
- [How to Evaluate Web Search for AI (Parallel)](https://x.com/p0/status/2094547390909010051)
- [Q2D-Web Benchmark for Agentic Web Search Retrieval](https://x.com/antoine_chaffin/status/2097783987028509073)
