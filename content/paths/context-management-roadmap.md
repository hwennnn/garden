---
title: Context Management Roadmap
description: "A stage-by-stage path for agent context engineering: prefix caching, skills, prune-and-spill compaction, and scoped memory."
tags: [roadmap, ai-infra]
date: 2026-12-24
---

Context management is how you keep an agent fast, cheap, and accurate as runs grow from five turns to five days. Work top to bottom; each stage builds one layer of the context pipeline.

```mermaid
flowchart LR
  S0[0: Prerequisites] --> S1[1: Prefix & Caching]
  S1 --> S2[2: Skills & Hygiene]
  S2 --> S3[3: Compaction & Retrieval]
  S3 --> S4[4: Durable Memory]
  S4 --> S5[5: Graphs & Self-Tuning]
```

## Stage 0: Prerequisites

**What to learn:** Start from the building blocks of how a language model reads text: **tokens** (small word chunks the model counts for billing and limits), the **context window** (maximum tokens per call), and the **KV cache** (reusing attention math when the start of a prompt stays unchanged across turns).

- [ ] [[ml-systems/tokens-and-embeddings|Tokens and Embeddings]]: how text maps to context budget
- [ ] [[ml-systems/kv-cache|KV Cache]]: why identical prefixes skip redundant compute
- [ ] [[ml-systems/prefix-reuse-and-chunked-prefill|Prefix Reuse and Chunked Prefill]]: how serving engines reuse cached prefixes
- [ ] [[ai-infra/prompting-techniques|Prompting Techniques]]: clear task framing before adding context layers
- [ ] [[ai-infra/context-management|Context Management]]: full context pipeline overview

**Exercise:** Instrument one 10-turn agent run and log input tokens, cached input tokens, and output tokens per turn. Compute the input-to-output ratio and cache hit rate.

**You're done when:** You can point to the exact turn where a cache miss happened and explain why.

## Stage 1: State, context, and KV-cache-friendly layout

**What to learn:** Separating stored state from the next model call, ordering system prompt blocks static-first, and avoiding mid-run cache busts.

- [ ] [[ai-infra/state-context-and-memory|State Context and Memory]]: what enters the next call vs what stays on disk
- [ ] [[ai-infra/semantic-caching|Semantic Caching]]: reusing work vs reusing answers, and scoping cache keys
- [ ] [[ai-infra/design-md|DESIGN.md]]: keeping style and visual rules in a dedicated repo file instead of the base prompt

**Exercise:** Refactor an agent's system prompt into two ordered arrays—`system_cached` (role, tool schemas, safety rules) and `system_dynamic` (git status, working directory, date)—and verify deterministic JSON key ordering for tool arguments.

**You're done when:** Turns 2 through 10 hit >80% prefix cache reuse with zero timestamps or volatile fields inside the cached prefix.

## Stage 2: Skills, progressive disclosure, and hygiene

**What to learn:** Trimming bloated system prompts, loading workflow instructions only when needed, and auditing skills against real transcripts.

- [ ] [[ai-infra/agent-skills|Agent Skills]]: progressive disclosure, 2% skill-index caps, artifact skills, and drift audits
- [ ] [[ai-infra/working-with-coding-agents|Working with Coding Agents]]: letting the model inspect its own environment instead of over-explaining

**Exercise:** Audit a repository's instruction file and skill folder. Cut conflicting rules, move task-specific checklists into on-demand `SKILL.md` files with one-line descriptions, and compare your kept skills against five recent session transcripts.

**You're done when:** Your root instruction file holds only repo gotchas and pointers, total skill-index metadata stays under 2% of the context window, and every kept skill matches how you actually work.

## Stage 3: Compaction, prune-and-spill, and retrieval

**What to learn:** Keeping oversized tool outputs out of the window without losing data, compacting to fixed schemas at ~85% capacity, and grounding answers in retrieved evidence.

- [ ] [[ai-infra/context-rot-and-attention-dilution|Context Rot and Attention Dilution]]: why accuracy drops before the token limit
- [ ] [[ai-infra/context-compaction-and-retrieval|Context Compaction and Retrieval]]: three memory tiers, prune-and-spill to disk, and schema compaction
- [ ] [[ai-infra/context-receipts-and-stable-prefixes|Context Receipts and Stable Prefixes]]: sending only changed context while preserving the cached prefix
- [ ] [[ai-infra/retrieval-and-grounding|Retrieval and Grounding]]: separating evidence lookup from claim verification

**Exercise:** Implement a tool-output interceptor that spills any output over 2,000 characters to a temp file, returns the tail plus the file path, and triggers schema compaction (`goal`, `decisions`, `files`, `open_errors`, `next_step`) when estimated tokens exceed 85% of the window.

**You're done when:** A 30,000-character test failure log stays out of the main prompt, the agent can still `read` or `grep` line 120 from the spilled file, and compaction preserves the original goal.

## Stage 4: Durable memory, scopes, and concurrency

**What to learn:** Moving persistent facts from conversation history to a structured `memory/` directory, scoping memory by user/agent/org, and preventing concurrent session corruption.

- [ ] [[ai-infra/session-vs-memory|Session vs Memory]]: conversation history vs cross-session facts, `memory/` directories, and scoped stores
- [ ] [[ai-infra/agent-memory-architecture|Agent Memory Architecture]]: episodic, semantic, and procedural memory, consolidation, and forgetting
- [ ] [[ai-infra/concurrent-session-writes|Concurrent Session Writes]]: preventing two resumes from overwriting one session file
- [ ] [[ai-infra/long-running-harness|Long-Running Agent Harness]]: externalizing state for 200+ hour trajectories

**Exercise:** Add a scoped `memory/{user,agent,org}/` store with atomic temp-file-and-rename writes, plus a secret-redaction check that blocks API keys or tokens from being written to memory.

**You're done when:** Two parallel sessions writing to the same store never corrupt a file, secrets are rejected before write, and a brand-new session picks up saved facts without replaying old transcripts.

## Stage 5: Context graphs and self-tuning memory

**What to learn:** Recording decision traces across people, policies, and approvals, and letting a background agent refine fixed-schema memory from run logs.

- [ ] [[ai-infra/context-graphs|Context Graphs]]: capturing entities, policies, and approval traces behind decisions
- [ ] [[ai-infra/self-tuning-agents|Self-Tuning Agents]]: fixed-schema memory updated by a background improver
- [ ] [[ai-infra/self-improving-agent-loops|Self-Improving Agent Loops]]: testing memory and skill edits with a separate checker

**Exercise:** Log three agent runs as structured decision traces (inputs, policies checked, tools called, outcome) and run an offline improver pass that proposes one update to a fixed-schema memory file, gated by a replay check on the three traces.

**You're done when:** Every memory update is traceable to a logged failure and passes replay without regressing earlier tasks.