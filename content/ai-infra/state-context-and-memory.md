---
title: State Context and Memory
tags: [ai-infra]
date: 2026-10-26
aliases: [agent memory]
description: "State continues a run, context is the next model input, and memory is information kept across steps."
---

An agent juggles three different kinds of information, and mixing them up causes most memory bugs:

- **State** is the data you need to continue a [[Durable Runs|run]] after a crash. It is the source of truth.
- **Context** is what you put into the next model call. It has a size limit.
- **Memory** is information you choose to keep across steps or across runs.

State has to survive failures. Context and memory are views you pick from it, not a copy of every past token. The full record of a run (inputs, tool results, decisions, files, events) is much bigger than any one context window.

```mermaid
flowchart LR
  State[durable state] -->|select| Context[next model call]
  Memory[cross-run memory] -->|retrieve| Context
  Context --> Model[model]
  Model -->|results, decisions| State
```

A summary shrinks old material. Retrieval picks what matters now. Neither should replace exact constraints, tool results, source ids, or approval decisions. Keep those verbatim.

A **scratchpad** is temporary working material: the current plan, open questions, and intermediate conclusions. Persistent memory is selected information saved outside the context window and loaded again later. Neither replaces execution records. An abandoned plan is not evidence that its tools ran ([context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).

[[session-vs-memory|Session vs Memory]] compares one conversation's history with durable memory and shows a small implementation. [[agent-harness|Agent Harness]] uses these views each turn. [[temporal-agent-workflows|Temporal Agent Workflows]] keeps recoverable orchestration state between turns.

## What goes into the next call?

Build the context in this order. Each layer has its own job, and later layers don't override earlier ones.

1. Fixed policy: identity, permissions, safety limits, output format, when to stop.
2. Current task: the goal, the user's constraints, and what "done" means.
3. Current plan: the active sub-goal, not every abandoned idea.
4. Exact facts: structured tool results, approvals, errors, and source ids.
5. Selected history: recent turns plus a summary of older ones.
6. Retrieved memory: only cross-run facts this step is allowed to see.
7. Remaining budget: steps, time, cost, and tool limits.

For example, a long research task keeps the original goal in structured state. It stores each tool result with its source and step id, summarizes old conversation but keeps exact numbers aside, retrieves evidence only for the next sub-question, and logs what went into each call.

## Is a bigger prompt better memory?

No. Unselected history costs more and can bury the one constraint that matters. Choose what goes in on purpose.

Log which items entered the context, so a bad answer can still be explained later. And never summarize away a tool result or an approval: that is often exactly the fact you need to resume.

## Compaction without a summary

Compaction doesn't have to be a "summarize this" prompt. One approach scores each tool call for relevance and drops the output of irrelevant ones, keeping code and state word for word. That skips the pause while a summary is written. Whichever method you use, the token budget that decides when to compact is covered in [[agent-budgets|Agent Budgets]]. [[context-compaction-and-retrieval|Context Compaction and Retrieval]] shows a fixed summary schema, safe compaction points, and an evidence store for long research runs.

### Memory with a fixed shape

Free-form memory notes tend to get underused, grow verbose, or lose facts. Giving memory files fixed fields turns upkeep into a small task you can score. [[self-tuning-agents|Self-Tuning Agents]] shows this in practice.

## Ordering the system prompt for prefix caching

What enters the next call should be ordered from most stable to most volatile so the serving engine reuses its KV cache. Put static blocks with `cache_control` first (role, tool schemas, coding and safety rules) and volatile blocks last (working directory, `git status`, repo config, dynamic MCP instructions) ([building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451), [Manus context engineering](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)). Even a single per-second timestamp at the top of the prompt invalidates the entire cached prefix.

Related: [[context-management|Context Management]], [[context-compaction-and-retrieval|Context Compaction and Retrieval]], [[session-vs-memory|Session vs Memory]].

## Sources

- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [Instant compaction by scoring tool output](https://x.com/SUOHA_AI/status/2100780634734002230)
- [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)
- [Building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)
