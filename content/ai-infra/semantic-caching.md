---
title: Semantic Caching
description: A prompt cache reuses the model's work on an identical prefix; a semantic answer cache reuses an old answer, so it needs tenant, freshness and version checks.
tags: [ai-infra]
date: 2026-10-26
---

"LLM caching" means two different things. A **prompt cache** reuses the provider's processing of a prompt prefix that matches exactly. The model still generates a fresh answer, so you never get an old reply. A **semantic answer cache** looks up earlier questions with a similar meaning and can return a stored answer without calling the model at all.

So the first saves compute, and the second skips the model.

## An example

Two requests that both start with the same 4,000-token policy and tool list can both get prompt-cache credit and still get different answers. That is fine.

Now someone asks "How many seats do we have?" and the semantic cache finds a stored answer to "What is our license count?". It returns yesterday's number. Whether that is OK depends on how fresh the data must be and whose data it was.

| Cache | What it reuses | Good for | What goes wrong |
|---|---|---|---|
| Prompt cache | Work on an exact prefix | Long, stable instructions, tools, examples | Any prefix change, expiry, model version changes |
| Semantic answer cache | A stored answer | Repeated, low-risk questions about slow-changing facts | Wrong near-match, stale answers, leaking data across users |

## Keep keys scoped

Put the tenant and the policy, data and model versions into every cache key. A 0.97 similarity match between two different tenants must never be served. Being similar is not the same as being allowed to see it.

> [!important]
> A semantic cache hit returns someone's old answer. Only allow it where a stale or slightly wrong answer is harmless.

For how prefix caching shows up in practice, see [[llm-observability|LLM Observability]].

## Sources

- [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)
- [Claude prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [ElastiCache semantic caching overview](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/semantic-caching-overview.html)
