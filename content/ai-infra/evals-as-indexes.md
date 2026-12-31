---
title: Evals as Indexes
description: Store online eval results as labelled columns next to agent traces, so a search agent filters by behavior instead of grepping text.
tags: [ai-infra]
date: 2026-11-05
---

**Evals as indexes** means storing the results of the evals you already run on production agent traces as searchable columns, so later searches filter by behavior instead of reading raw text. An eval such as "what did the user ask for?" or "did it get done?" becomes a label you can put in a `WHERE` clause.

It matters because agent failures rarely leave a keyword behind. A long run can hold thousands of model and tool calls, and the failure may be a dropped request, a user correction, or a tool call that "succeeded" but did the wrong thing.

## Why plain search struggles

Say a **data agent** (an agent that answers questions about production traffic by writing SQL over traces) has to find email requests that never got sent. Without an index it has three options, and each falls short:

- **Read traces one by one.** This is slow, and it fills the context window with noise. As context grows, earlier evidence gets cut or compacted away.
- **Search by keyword.** `LIKE` or grep only finds the phrases it thinks to try. "Did the agent follow its policy?" has no word to search for.
- **Vector search.** It finds passages with different wording, but questions like "did it repeat a mistake after being corrected?" still need judging across several spans.

## How it works

```mermaid
flowchart LR
  T[production traces] --> E[online evals: LLM judges]
  E --> S[scores table: judge, label, reason, span ids]
  Q[question] --> D[data agent writes SQL]
  S --> D
  D --> V[read cited spans to verify]
```

Each eval writes a row per trace: the eval name, its label, a short reason, and links to the supporting spans. For the email question, three evals do the work:

| Eval | Example labels |
|---|---|
| `requested_action` | `send_email`, `schedule_meeting` |
| `action_outcome` | `completed`, `pending_approval`, `not_done`, `failed` |
| `failure_recovery` | `recovered`, `unresolved` |

The query then becomes a filter: action is `send_email`, outcome is not `completed`, and recovery is not `recovered`. The agent still reads the cited spans, but it spends its effort checking evidence instead of hunting for it. The index reuses evals you already run for monitoring, so search adds little labelling cost ([[llm-judges|LLM Judges]]).

## What one benchmark found

One team built a benchmark of 4,000+ long agent traces (over 1B tokens) and 50+ questions with human-checked evidence. Indexing reused 18 monitoring evals, about 40,000 eval runs, for about $60.

Averaged over seven models, indexes raised answer quality by 22.7% and recall by 54.8%. They cut input tokens by 23.9% and search time by 21.4%.

## When it isn't worth it

- **Small data.** If a preview of every trace fits in one model call, the agent can skim it and search directly.
- **Unreliable evals.** An eval that over-fires buries real cases, and one that under-fires hides them. Some models took labels at face value, so check evals against hand-labelled examples first ([[error-analysis|Error Analysis]]).

> [!important]
> An index only points the search somewhere. The agent should still read the cited spans before trusting a label.

Related: [[llm-observability|LLM Observability]], [[evaluation|Evaluation]].

## Sources

- [Searching a billion tokens of agent data](https://www.judgmentlabs.ai/blogs/evals-as-indexes)
- [Evals as indexes, results thread](https://x.com/andrew_li03/status/2118068898956517601)
- [Searching large trace corpora](https://x.com/alexshander03/status/2118070220657217762)
