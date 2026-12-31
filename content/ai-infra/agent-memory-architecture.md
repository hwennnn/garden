---
title: Agent Memory Architecture
description: How to structure episodic, semantic, and procedural memory stores, consolidate raw runs into durable knowledge, and forget stale facts.
tags: [ai-infra, memory, context-management]
date: 2027-01-01
---

An agent's **memory architecture** is the set of external stores and background processes that decide what survives after a session ends, how it is indexed, and when it gets replaced or deleted. Without structure, a flat log of saved notes grows into a noisy pile of contradicting facts that triggers [[context-rot-and-attention-dilution|context rot]] on every turn.

## Three kinds of long-term memory

The CoALA framework (Cognitive Architectures for Language Agents) borrows a split from cognitive science that maps cleanly onto real storage systems ([CoALA](https://arxiv.org/abs/2309.02427)):

| Memory type | What it stores | Concrete example | Typical backing store |
|---|---|---|---|
| **Episodic** | Past experiences, runs, and outcomes | "Last Tuesday's deploy failed because migration 042 locked `orders`" | Append-only event log or vector-indexed run summaries |
| **Semantic** | General facts, entities, and preferences | "Production uses Postgres 16; reports use UTC" | Structured records, key-value store, or temporal knowledge graph |
| **Procedural** | How to do things: rules, prompts, skills, code | "Always run `pg_stat_activity` before altering `orders`" | Versioned instruction files, [[agent-skills|Agent Skills]], or tool code |

Mixing these three in one vector store causes predictable failures. A one-off episode ("user asked for CSV today") gets retrieved as a permanent semantic preference, or a semantic fact gets appended to the system prompt instead of living in a queryable record.

## Paging and retrieval scoring

Because working context is small, memory has to page facts in and out like virtual memory in an operating system. **MemGPT** treats the context window as RAM and external storage as disk, giving the agent explicit tools to read, write, and search archival memory while keeping a small editable "core memory" block pinned in the prompt ([MemGPT](https://arxiv.org/abs/2310.08560)).

When retrieving from episodic or semantic stores, pure cosine similarity surfaces old, trivial matches. **Generative Agents** scores each candidate memory by combining three normalized signals ([Generative Agents](https://arxiv.org/abs/2304.03442)):

```text
score(m) = w_recency * exp(-lambda * hours_since_access)
         + w_importance * importance(m)
         + w_relevance * similarity(query, m)
```

Recency decays exponentially since the last time a memory was accessed (not just created), importance distinguishes a major architecture decision from small talk, and relevance matches the current task.

## Three storage levels: flat file, structured records, retrieval

You do not need a vector database on day one. Memory implementations usually evolve through three levels ([Glassbox: How a bot like Orca's is built](https://glassbox.hwendev.com/docs/how/long-lived-bot)):

1. **Flat Markdown file:** simple, cheap, human-inspectable, and predictable. The reviewed revision of Orca (`fe255ac`, as inferred in Glassbox) used a bounded memory file plus topic files with no per-message vector retrieval—showing how far a clean file layout goes before retrieval complexity pays off.
2. **Structured records:** a table of `(key, value, source, created_at, status)` rows (for example, `("preferred_language", "User prefers TypeScript", "chat", "2027-01-01", "active")`). Supports clean updates, provenance, contradiction handling, and explicit deletion.
3. **Retrieval-based memory:** hybrid keyword + semantic search ranked by relevance, recency, importance, source authority, scope, and confidence—needed once durable knowledge outgrows what fits in a bounded file.

## Consolidation: turning episodes into knowledge

Raw session transcripts are too noisy to keep forever. **Consolidation** is the background pass—similar to sleep in humans—that reads recent episodic logs and distills them into compact semantic facts and procedural updates.

```mermaid
flowchart LR
    A[Working context] -->|session end| B[Episodic store: raw runs]
    B -->|consolidation job| C[Extract candidate facts]
    C --> D{Conflicts with existing?}
    D -->|no| E[Insert into Semantic store]
    D -->|yes| F[Supersede old fact with valid_to timestamp]
    B -->|repeated failure pattern| G[Propose Procedural skill or rule]
```

A consolidation job should do three things:

1. **Deduplicate and merge.** Collapse five episodes showing "user prefers short bullet replies" into one semantic fact with a higher confidence count.
2. **Track validity windows.** Store `valid_from` and `valid_to` timestamps on semantic facts (a bi-temporal model). When a user switches default database from MySQL to Postgres, mark the MySQL fact as superseded instead of letting both coexist and contradict each other.
3. **Promote repeated fixes to procedural memory.** If the same error appears across three episodes, turn the workaround into a reviewed rule or skill—with human or eval review, since unreviewed self-edits can lock in bad habits (see [[self-improving-agent-loops|Self-Improving Agent Loops]]).

### Overnight consolidation and optimistic concurrency

A clean pattern for background consolidation runs a model pass with **tools disabled** so it can only *propose* a candidate memory update (for example, replacing `"User prefers MongoDB"` with `"User prefers PostgreSQL over MongoDB"`). Deterministic application code then validates the proposal before writing:

- Reject outputs containing credentials, tokens, or secrets.
- Reject deletions of protected or pinned facts.
- Apply an **optimistic concurrency check** (`UPDATE memories SET ... WHERE version = $start_version`) so the job fails safely if the user edited memory while the background pass was running.

| Dimension | Compaction | Consolidation |
|---|---|---|
| **Goal** | Fit the active conversation inside the context window | Improve durable long-term memory quality |
| **Scope** | Single running session | Across many sessions and episodes |
| **Trigger** | Token pressure (e.g., 75%–85% of budget) | Periodic schedule (e.g., overnight) or session end |

## Forgetting: why deletion is a feature

Keeping every memory forever makes retrieval slower and less accurate over time. Deliberate **forgetting** keeps the store sharp:

- **Time-to-live (TTL) by scope.** Temporary task state expires in hours; scratch notes expire in days; durable user facts persist until superseded.
- **Decay and archiving.** Memories that are never retrieved lose recency weight and move from hot retrieval indexes to cold archive storage.
- **Tombstones over silent overwrite.** When a fact is retracted or contradicted, record a tombstone or `superseded_by` pointer so a replay or audit can still see what the agent believed at an earlier date, while normal retrieval filters out inactive rows. When a changed memory reaches an active session, [[context-receipts-and-stable-prefixes|context receipts]] send the difference without rewriting the cached prompt prefix.
- **Privacy and redaction.** Never let secrets, session tokens, or transient PII cross from episodic logs into semantic memory; scrub before indexing.

> [!important]
> Memory without consolidation and forgetting degrades into noise. Treat every write to long-term memory as a schema-checked state transition—with timestamps, scope, and a way to supersede stale facts.

## Sources

- [Cognitive Architectures for Language Agents (CoALA)](https://arxiv.org/abs/2309.02427)
- [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560)
- [Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442)
- [How a bot like Orca's is built (Glassbox)](https://glassbox.hwendev.com/docs/how/long-lived-bot)
