---
title: Retrieval and Grounding
tags: [ai-infra]
date: 2026-11-08
aliases: [grounding]
description: "Retrieval finds evidence, grounding keeps the answer to that evidence, and a citation must actually support its claim."
---

Retrieval finds the passages that might answer a question. Grounding means the answer only says what those passages say. A citation links a claim to the passage that backs it. These are three separate jobs, and each can fail on its own.

A citation is not proof. A nicely formatted `[3]` only shows the model printed an id. A correct citation needs the source to exist, to have been in the model's input, and to actually say what the claim says.

It is tempting to skip retrieval and paste every row into the prompt. Then nothing ranks the evidence, and filters like "only this customer's data" or "only this year" are easy to forget.

[[web-crawling-and-search/garden-mcp-search|Garden MCP Search with FTS5 and In-Memory Embeddings]] follows a bug report from the first search to the passage an agent can cite.

## Building a grounded answer

```mermaid
flowchart LR
  Q[question] --> S[set scope] --> R[retrieve] --> RR[rerank] --> F[fetch chunks]
  F --> W[write answer] --> V[check claims]
  V --> A{covered?}
  A -->|yes| Ans[answer]
  A -->|no| Ab[ask or abstain]
```

1. **Set scope.** Work out the tenant, time range, document type and names in the question.
2. **Retrieve** candidates with both keyword and meaning-based (embedding) search (see [[web-crawling-and-search/keyword-search-and-bm25|Keyword Search and BM25]] and [[web-crawling-and-search/billion-scale-vector-search|Billion-Scale Vector Search]]).
3. **Rerank** them against the exact question. A reranker is a slower, more precise scorer run on the shortlist (see [[web-crawling-and-search/hybrid-search-and-reranking|Hybrid Search and Reranking]]).
4. **Fetch chunks**, short passages that keep a stable document id and where they came from.
5. **Write the answer** using only the evidence ids it was given.
6. **Check** that each claim's ids exist and the passage supports it.
7. **Answer, ask a clarifying question, or abstain.**

For long research runs, the same pipeline sits behind a search tool so the agent can fetch chunks by ID instead of re-reading documents; see [[context-compaction-and-retrieval|Context Compaction and Retrieval]].

The model may suggest better search queries. The hard limits stay in code: tenant, permissions, time range, source type, how many candidates, and how fresh. The model can widen the meaning of a search, but never what the user is allowed to see.

## Checking claims

Have the model return claims as data: the text, the `source_ids`, and a confidence. Then plain code rejects unknown ids, builds the links from stored metadata, and flags claims the passage does not support.

Watch numbers closely. A passage about a 60-day refund window does not support a claim about 30 days, even though almost every word matches. Similar wording is not the same as support.

Never trust a URL the model wrote. Build links from your own records.

## Which step broke?

Fix the first step that went wrong. A longer answer prompt will not fix a wrong document.

| What you see | Where to look |
|---|---|
| Wrong document | Scope or retrieval |
| Right document, wrong passage | Chunking or reranking |
| Right passage, wrong answer | Answer writing and the claim format |
| Right answer, wrong citation | Stable ids and link building |
| Confident answer with no passage | Should have asked or abstained |
| Old evidence beats new | Version filters |

Test retrieval, answer faithfulness and citation correctness separately. When the evidence does not cover the question, abstaining is a correct result, not a failure.

Grade the finder and the writer on their own metrics. For the finder, hit@k asks whether at least one correct passage landed in the top k, and recall@k asks what share of the correct passages made it. In one support-assistant run, hit@2 was 0.93 and recall@2 was 0.88; of 18 failing replies, 1 failed in the finder and 17 in the writer. That split sent the work to the writer, not to search.

## On-device search

A small embedding model can run on a laptop to index files, images and audio, so desktop search matches meaning, not just file names.

## Sources

- [Local search with a small embedding model](https://x.com/xueyu1125/status/2109278327890760093)
- [Evals: how to know whether an AI system actually works](https://x.com/sermakarevich/status/2106453816757354947)
