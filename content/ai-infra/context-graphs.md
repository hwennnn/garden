---
title: Context Graphs
description: A context graph records the entities, tool calls, approvals, and decisions behind an agent's work so the "why" can be queried and audited.
tags: [ai-infra]
date: 2026-10-26
---

A **context graph** is a connected record of what shaped an agent's decision: the people and systems involved, the policies it checked, the tools it called, and who approved what. It is not a vector database and not a dump of the model's hidden reasoning. It is a saved record you can query, audit, replay, and point to as precedent next time.

## Beyond retrieval

[[retrieval-and-grounding|Retrieval]] usually returns chunks of text. A context graph returns relationships and history. Vectors are good at "find related text"; graphs are good at "explain connected state over time".

| Layer | Stores | Answers |
|---|---|---|
| Vector index | Embeddings of chunks, messages, notes | What text is similar to this? |
| Keyword index | Exact terms, names, IDs | Where did this exact account appear? |
| Knowledge graph | Entities and typed relationships | How are these things connected? |
| Decision trace graph | Inputs, actions, approvals, outcomes over time | Why did we decide this, and what precedent applies? |

One framing splits agent memory into three layers: **short-term** (turns and the current task), **long-term** (entities extracted across conversations), and **reasoning memory** (auditable traces of what was queried, what evidence was considered, and what action was taken).

## Decision traces

Business systems usually keep the final state and lose how it got there. A CRM stores "20% discount", while the real context was a service exception, a policy cap, a prior precedent, open incidents, and a finance approval. Typed edges make that path queryable:

```mermaid
flowchart LR
  D[discount decision] -->|CONSIDERED| I[incident 123]
  D -->|APPLIED_POLICY| P[policy v3.2]
  D -->|MATCHED_PRECEDENT| E[prior exception 77]
  D -->|APPROVED_BY| F[finance approver]
  D -->|WROTE_STATE| C[CRM opportunity]
```

Capture the graph while the agent works, not by rebuilding it later: record tool calls, retrieved sources, permission checks, approvals, and the final decision with a short rationale, and link each state write to the evidence behind it. Do not persist hidden chain-of-thought; persist evidence, tool results, user-visible rationale, and decisions.

## Risks

| Risk | Failure | Control |
|---|---|---|
| Stale memory | Agent relies on an outdated policy | Effective dates, versions, freshness checks, source links |
| Permission leakage | Graph exposes facts inferred from documents the user cannot read | Node- or edge-level ACLs, tenant filters, source-aware retrieval |

> [!important]
> Store decision lineage, not just facts, and apply the source documents' permissions to everything derived from them.

Related: [[state-context-and-memory|State Context and Memory]].

## Sources

- [Create Context Graph](https://create-context-graph.dev/)
- [Context graphs: AI's trillion-dollar opportunity](https://foundationcapital.com/ideas/context-graphs-ais-trillion-dollar-opportunity)
- [neo4j-agent-memory](https://github.com/neo4j-labs/agent-memory)
