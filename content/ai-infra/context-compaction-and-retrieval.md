---
title: Context Compaction and Retrieval
description: Long research agents keep a small working context, structured notes, and a searchable evidence store, and compact only at safe checkpoints.
tags: [ai-infra]
date: 2026-11-10
aliases: [context compaction]
---

Context compaction replaces old turns in an agent's context with a shorter summary, so a long run can keep going after the history outgrows the window. Retrieval is its partner: the full evidence lives outside the context, and the agent pulls back only the pieces the next step needs.

Why not just use a bigger window? Models recall less as the context fills up, so a bigger window is not free memory. Anthropic calls this "context rot" and treats context as a budget with diminishing returns ([context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). The split between state, context and memory is covered in [[state-context-and-memory|State Context and Memory]].

## Three tiers of memory

A long research agent keeps information in three places, each with its own job.

- **Working context** holds the goal, the plan, and the last few loops word for word. It is the only tier the model reads directly.
- **Running notes** are a structured file the agent rewrites as it goes: what it found, what is still open, what failed. Anthropic's agents keep a to-do list or a `NOTES.md` and read it back after a context reset ([structured note-taking](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).
- **The evidence store** keeps every fetched page or file, split into chunks with stable IDs. Nothing here enters the context unless a search asks for it.

```mermaid
flowchart TD
  Src[fetched pages and files] --> Store[(evidence store: chunks with IDs)]
  Store -->|search tool: top-k chunks| WC[working context: goal, plan, last few loops]
  WC --> Model[model]
  Model -->|new findings with chunk IDs| Notes[running notes]
  Notes -->|read back after compaction| WC
  WC -->|older loops, at a checkpoint| Compact[compact to schema]
  Compact --> Notes
```

The agent keeps lightweight references (paths, links, IDs) and loads the data only when needed. Anthropic calls this the "just in time" approach ([context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).

## Compact to a schema, not prose

A free-form summary drops whatever the summarizer thought was minor. A fixed set of fields makes the loss visible and keeps citations attached to claims. Claude Code's compaction keeps decisions and unresolved bugs and drops repeated tool output ([context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). For a research run, a schema like this works:

```yaml
goal: "Compare write amplification in LSM trees and B+ trees"
open_questions:
  - "How does leveled compaction change read cost?"
findings:
  - claim: "Leveled compaction keeps non-overlapping files per level"
    evidence: [doc-17#c4, doc-22#c1]
dead_ends:
  - "Vendor benchmark pages: no method given"
next_plan: "Search for measured write amplification numbers"
```

Every finding carries its evidence IDs, so a later step can fetch the exact chunk again. Exact numbers, tool results and approvals stay verbatim, as [[state-context-and-memory|State Context and Memory]] explains. Anthropic suggests tuning the compaction prompt on real traces: first make sure nothing important is lost, then cut the extra text.

### When to compact

Most APIs trigger compaction at a token count you choose. OpenAI's server-side compaction runs when the input crosses `compact_threshold`, and its example uses 200,000 tokens ([OpenAI compaction](https://developers.openai.com/api/docs/guides/compaction)). LangChain's summarization middleware can trigger on a fraction of the model's window, a token count, or a message count, and keeps the last 20 messages by default ([LangChain middleware](https://docs.langchain.com/oss/python/langchain/middleware/built-in)). Claude offers both a threshold mode and on-demand compaction that can keep recent turns word for word ([Claude compaction](https://platform.claude.com/docs/en/build-with-claude/compaction)).

The token count says *when it is needed*. The loop structure says *when it is safe*. Compact at a loop boundary, after the step's results are saved, never halfway through writing a synthesis. Anthropic's research agents summarize a finished work phase and store it in external memory before starting the next one ([multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system)).

This is the same idea as a checkpoint in [[durable-runs|Durable Runs]]. Temporal's Continue-As-New checkpoints workflow state into a fresh history "at spots where you are ready to checkpoint your state" ([Continue-As-New](https://docs.temporal.io/workflow-execution/continue-as-new)). Make the compaction step idempotent: the same input history plus the same checkpoint ID should produce one stored summary, even after a retry. See [[temporal-agent-workflows|Temporal Agent Workflows]] and [[temporal-workflows|Temporal Workflows]].

### Comparing compaction strategies

Not every compaction method makes the same trade-off between recall, latency, and [[ml-systems/kv-cache|KV-cache]] reuse:

| Strategy | How it works | Keeps KV prefix? | Best for | Main failure mode |
|---|---|---|---|---|
| **Sliding window** | Drop oldest turns past N tokens | No (prefix shifts every turn) | Short stateless chat | Drops early requirements and breaks prefix caching |
| **Tool-result clearing** | Replace old raw tool outputs with one-line placeholders + file path | Partially (until rewrite) | Coding and search agents | Loses exact error lines if not spilled to disk first |
| **Anchored structured summary** | Compress turns 1..k into a fixed schema (goals, decisions, files, open bugs) | Yes, between compaction points | Long single-agent runs | Drift or hallucinated state if free-form prose is used |
| **Sub-agent offloading** | Delegate noisy exploration to a fresh context, return a short digest | Yes (parent stays clean) | Research and multi-file triage | Coordination overhead and ~15× token multiplier if overused |

Start with tool-result clearing (prune-and-spill) because it removes the highest-[[context-rot-and-attention-dilution|distractor]] tokens first. Trigger anchored summarization only when total context crosses a fixed ceiling (such as 70%–85% of the effective budget), so the prompt stays append-only and cache-friendly between compactions.

## Retrieval instead of re-reading

Once evidence lives in a store, the agent searches it through a tool instead of re-reading whole documents.

1. **Hybrid search.** Run BM25 (keyword matching) and vector search (meaning) side by side. BM25 catches exact IDs and rare terms that embeddings miss.
2. **Fuse the lists.** Reciprocal rank fusion adds `1 / (k + rank)` for each list a chunk appears in; Elasticsearch defaults `k` to 60 ([RRF](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)).
3. **Rerank.** A reranker scores each candidate against the exact query and sorts by relevance ([Cohere Rerank](https://docs.cohere.com/docs/rerank-overview)).
4. **Return top-k chunks** with their IDs as the tool result.

In Anthropic's tests, reranking the top 150 candidates down to 20 cut the top-20 retrieval failure rate from 5.7% to 1.9% when combined with contextual embeddings and BM25 ([contextual retrieval](https://www.anthropic.com/engineering/contextual-retrieval)). More chunks is not always better: going from 20 to 50 retrieved documents improved answers by only about 1.5% for one model ([Lost in the Middle](https://arxiv.org/abs/2307.03172)). [[retrieval-and-grounding|Retrieval and Grounding]] covers checking the citations that come back.

### Retrieval ranking for agent context

Standard search ranks chunks by query similarity alone, which is not enough for an agent window. Three extra ranking signals prevent wasted tokens:

- **Recency weighting.** For evolving state (recent commits, live incident logs, updated docs), blend semantic score with a time-decay factor so stale facts do not outrank current ones.
- **Diversity via MMR (Maximal Marginal Relevance).** Penalize candidate chunks that are near-duplicates of chunks already selected. Five distinct passages beat five overlapping paragraphs from the same page, because duplicates amplify [[context-rot-and-attention-dilution|attention dilution]].
- **Token-budget packing.** Rank by information density (relevance per token), not raw score, and place the highest-value chunks at the start or end of the injected block rather than burying them in the middle. See [[web-crawling-and-search/hybrid-search-and-reranking|Hybrid Search and Reranking]] for the underlying BM25 + dense + cross-encoder pipeline.

### Map-reduce over many sources

When the sources are too many for one context, split the work. Each subagent reads a group of sources in a clean context and returns a condensed summary, often 1,000 to 2,000 tokens ([context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). Ask every digest to cite chunk IDs. The coordinator then reasons over the digests and fetches a raw chunk by ID whenever it needs to check a claim.

Subagents can also write full results to storage and pass back references, which avoids a "game of telephone". Anthropic's research system ends with a citation pass that matches each claim to a location in the source documents ([multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system)).

Fanning out costs tokens: Anthropic measured multi-agent systems using about 15× the tokens of a chat ([multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system)). The shape matches [[mapreduce-and-gfs|MapReduce]]: map per group, reduce at the coordinator. [[dynamic-workflows|Dynamic Agent Workflows]] covers fanning work out.

## Prune-and-spill and KV-cache layout

Dropping the middle of a long tool output permanently ("permanently-lossy pruning") breaks debugging whenever the real error sits in the cut section. **Prune-and-spill** keeps a short slice in context (for shell output, the tail where errors appear), writes the full result to disk, and leaves the file path and offset so the model can `grep` or `read` it back ([Pi dev notes](https://x.com/MaxForAI/status/2091056022551187579)). Across 19 real sessions on GLM-5.3 and DeepSeek V4 Flash, prune-and-spill cut context size by **26%–35%** and uncached prefill tokens by **72%–88%** without losing recoverability.

Design compaction around the **KV cache** (key-value cache—the model server's reuse of earlier attention math when the start of the prompt stays identical). Production agents average roughly a **100:1** input-to-output token ratio, and cached input tokens cost around 10x less than uncached ones ([Manus context engineering](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)). Keep earlier turns append-only between compactions, avoid removing tool definitions mid-run (mask disallowed tool tokens instead), and trigger structured compaction only when total estimated tokens cross a clear ceiling such as **85%** of the window ([building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)). See [[context-management|Context Management]] for the end-to-end pipeline.

## Testing it

**Planted facts.** The needle-in-a-haystack test hides one fact in filler text and sweeps context length against needle depth ([NIAH](https://github.com/gkamradt/LLMTest_NeedleInAHaystack)). Do the same with your own corpus: plant known facts in the evidence store, then check the final report cites them.

**Do not stop at one needle.** RULER found that models scoring almost perfectly on plain needle tests still dropped sharply on harder tasks as length grew, and only half of those claiming 32K tokens did well at 32K ([RULER](https://arxiv.org/abs/2404.06654)). Models also use facts at the start or end of the context better than facts in the middle ([Lost in the Middle](https://arxiv.org/abs/2307.03172)).

**Plot quality against size.** Run the same task with more and more sources and chart answer quality and citation accuracy. RULER reports scores per length for the same reason: a single average hides where quality falls off. Use [[evaluation|Evaluation]] and [[eval-harness|Eval Harness]] to rerun the curve after each change.

> [!important]
> Keep the working context small and structured, push everything else into a searchable store with chunk IDs, and compact only at a checkpoint where the run could safely restart.

## Sources

- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- [Introducing Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval)
- [Claude compaction](https://platform.claude.com/docs/en/build-with-claude/compaction)
- [OpenAI compaction](https://developers.openai.com/api/docs/guides/compaction)
- [LangChain prebuilt middleware](https://docs.langchain.com/oss/python/langchain/middleware/built-in)
- [Temporal Continue-As-New](https://docs.temporal.io/workflow-execution/continue-as-new)
- [Elasticsearch reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)
- [Cohere Rerank overview](https://docs.cohere.com/docs/rerank-overview)
- [Needle in a Haystack](https://github.com/gkamradt/LLMTest_NeedleInAHaystack)
- [RULER](https://arxiv.org/abs/2404.06654)
- [Lost in the Middle](https://arxiv.org/abs/2307.03172)
- [Pi dev notes on prune-and-spill compaction](https://x.com/MaxForAI/status/2091056022551187579)
- [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)
- [Building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)
