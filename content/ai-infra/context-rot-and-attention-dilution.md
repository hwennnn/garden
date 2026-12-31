---
title: Context Rot and Attention Dilution
description: Why long prompts lose accuracy before hitting the token limit, how softmax attention dilutes signal, and how to defend against it.
tags: [ai-infra, context-management, llm]
date: 2027-01-01
---

**Context rot** is the steady drop in a model's accuracy as input length grows, even when every fact needed for the answer is still inside the context window. Your agent's 40th turn ignores a rule from turn 2 not because the rule scrolled out, but because the model's attention is now spread across tens of thousands of competing tokens.

## Why longer context hurts recall

In a transformer's self-attention layer, each new token computes a compatibility score with every earlier token, and `softmax` normalizes those scores so they sum to 1 (see [[ml-systems/attention|Attention]]). As the sequence grows from 1,000 tokens to 100,000 tokens, the same probability mass of 1.0 has to cover 100 times as many keys.

Even small background scores on irrelevant tokens add up. **Attention dilution** happens when thousands of semi-related tokens (old stack traces, stale search results, verbose JSON blobs) collectively steal probability weight from the few tokens that actually matter.

Three effects compound this:

- **Position bias (Lost in the Middle).** Liu et al. showed a U-shaped recall curve across models: accuracy is highest when the target fact sits at the very start or very end of the prompt, and drops sharply when it is buried in the middle ([Lost in the Middle](https://arxiv.org/abs/2307.03172)).
- **Distractor interference.** Chroma's Context Rot study tested 18 frontier models and found that performance degrades non-uniformly with length, and drops much faster when the filler contains **distractors**—passages that look lexically or semantically similar to the target question without answering it ([Chroma Context Rot](https://research.trychroma.com/context-rot)).
- **Multi-hop decay.** Single-fact lookup ("needle in a haystack") hides the real damage. RULER showed that models scoring near 100% on plain needle tests drop steeply on multi-hop tracing and aggregation as length grows, with only half of models claiming 32K context maintaining quality at 32K ([RULER](https://arxiv.org/abs/2404.06654)).

```mermaid
flowchart LR
    A[Long agent history] --> B[Thousands of keys in softmax]
    B --> C[Attention dilution]
    A --> D[Similar stale tool outputs] --> E[Distractor interference]
    A --> F[Target rule buried mid-prompt] --> G[Lost in the middle]
    C --> H[Missed constraints and wrong tool calls]
    E --> H
    G --> H
```

## A concrete failure mode

Suppose a coding agent runs `pytest` five times while debugging a failing test. Each run dumps 1,800 tokens of traceback, and three of those tracebacks mention the same file name (`auth.py`) with slightly different line numbers.

By turn 15, the context holds 9,000 tokens of near-duplicate tracebacks. When the model predicts the next edit, `auth.py` appears dozens of times across outdated states. Attention splits between the current traceback and four obsolete ones, and the model applies a fix for an error it already resolved six turns ago.

## Effective context vs advertised context

An advertised 200K or 1M token window is a **hard ceiling**, not a flat accuracy plateau. Treat every model as having a smaller **effective context budget**—the length where your task's accuracy stays within your acceptable error bar.

| Signal | What it looks like in traces | Typical cause |
|---|---|---|
| Ignored early constraint | Model violates a formatting or safety rule from turn 1 | Rule sits in the middle after long tool dumps |
| Stale-state regression | Agent re-applies an old fix or re-reads a deleted file | Obsolete tool outputs act as semantic distractors |
| Reasoning drift | Model stops checking edge cases on long trajectories | Multi-hop attention dilution across turns |

## Practical defenses

Anthropic treats context as a finite budget with diminishing marginal returns per token ([effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)). Four engineering patterns keep signal high:

1. **Clear stale tool outputs first.** Old raw tool responses (especially shell logs and search pages) are the highest-distractor, lowest-value tokens in a trajectory. Replace them with short summaries or file references before touching recent reasoning. [[tool-engineering|Tool Engineering]] covers returning compact tool output from the start. See [[context-compaction-and-retrieval|Context Compaction and Retrieval]].
2. **Put critical instructions at the edges.** Place stable rules in the system prompt (the start, which also preserves the [[ml-systems/kv-cache|KV cache]] prefix, lowering [[ml-systems/inference-routing-and-latency|time to first token]]) and restate the active goal or checklist near the end of the prompt, where recency attention is strongest.
3. **Isolate noisy sub-tasks in sub-agents.** A sub-agent that greps 30 files and returns a 300-token structured finding keeps 40,000 tokens of distractor text out of the parent's attention window.
4. **Rank retrieved chunks for diversity, not just similarity.** Feeding ten near-duplicate chunks wastes context and creates distractors. Pair [[web-crawling-and-search/hybrid-search-and-reranking|hybrid search and reranking]] with deduplication before injecting chunks.

> [!important]
> A bigger context window does not fix attention dilution. Measure task accuracy across context lengths on your own workload, and compact or isolate work well before the hard token limit.

## Sources

- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172)
- [Context Rot: How Increasing Input Tokens Impacts LLM Performance (Chroma)](https://research.trychroma.com/context-rot)
- [RULER: What's the Real Context Size of Your Long-Context Language Models?](https://arxiv.org/abs/2404.06654)
- [Effective Context Engineering for AI Agents (Anthropic)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
