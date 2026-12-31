---
title: Context Management
description: "End-to-end context engineering for agents: prefix caching, progressive disclosure, prune-and-spill compaction, skills, and external memory."
tags: [ai-infra, hub]
date: 2026-12-24
---

**Context management** decides which bytes enter a language model's **context window** (the maximum text it can read in one call), which bytes stay on disk, and which facts survive into tomorrow's run. A **token** is a small chunk of text, roughly three-quarters of an English word.

Consider a 10-turn debugging session. On every turn, the agent resends 20,000 tokens of system instructions, prior messages, and test logs just to get back a 200-token edit, a **100:1** input-to-output token ratio ([Context Engineering for AI Agents](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)). Because input dominates every turn, how you lay out and trim context controls cost, speed, and accuracy together.

```mermaid
flowchart LR
  Static[Static Prefix: Role + Tool Schemas] --> Cache[KV-Cache Prefix]
  Dynamic[Dynamic Tail: Git + Repo Rules + Memory] --> Window[Model Context Window]
  Cache --> Window
  Window -->|tool call| Tool[Tool Output]
  Tool -->|"#gt; threshold"| Spill[Spill Full Output to Disk]
  Spill -->|short excerpt + path| Window
  Window -->|"#gt; 85% full"| Compact[Structured Compaction]
  Compact --> Window
  Window -->|end of task| Mem[(Scoped memory/ Files)]
```

## 1. The new rules of context engineering

Instruction bloat hurts modern models more than missing rules. Anthropic removed ~80% of Claude Code's system prompt for newer models with no measurable drop on coding evals ([new rules of context engineering](https://x.com/trq212/status/2080710971228918066), [summary](https://x.com/Voxyz_ai/status/2080760935455576540)). Conflicting rules ("add comments where helpful" vs "never write comments") waste reasoning tokens reconciling instructions instead of solving the task.

Five habits replace long rule lists:
- **Judgment over rigid rules**: state the target outcome ("match surrounding code style") instead of hard bans.
- **Expressive interfaces over few-shot examples**: tight enums and typed tool parameters guide exploration better than rigid examples.
- **Progressive disclosure**: keep root instruction files (`CLAUDE.md`, `AGENTS.md`) to gotchas only and load workflow instructions only when needed.
- **Short tool descriptions**: trim bloated schemas and move multi-tool workflows to code or search ([Code execution with MCP](https://www.anthropic.com/engineering/code-execution-with-mcp)).
- **Auto-memory**: save recurring facts in dedicated memory files instead of stuffing them into the main instruction file.

Read [[state-context-and-memory|State Context and Memory]] for the split between stored state, working context, and durable memory.

## 2. KV-cache-aware context layout

When the start (prefix) of a prompt matches an earlier call, the model server reuses its earlier attention math, called the **KV cache** (key-value cache), instead of recomputing it from scratch (**prefill**). On frontier models, cached input tokens cost roughly 10x less than uncached tokens (for example, $0.30/MTok vs $3.00/MTok) ([Manus context engineering](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)).

Because the cache matches strictly from token zero onward, changing one word near the top invalidates every cached token after it. Four rules keep hit rates high:
1. **Order system blocks static-first**: put stable blocks with `cache_control` (identity, tool definitions, safety rules) before volatile blocks (working directory, `git status`, repo config, dynamic MCP instructions) ([building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)). Never put a per-second timestamp at the start of the system prompt.
2. **Keep history append-only**: never edit earlier messages mid-run, and serialize JSON tool arguments in a fixed key order.
3. **Mask tools instead of removing them**: deleting a tool mid-run busts the prefix cache. Instead, use **logit masking** (blocking disallowed tool tokens during generation) when state restricts actions ([Manus context engineering](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)).
4. **Keep failed attempts in context**: seeing an error trace stops the model from repeating the same mistake on the next turn.

## 3. Prune-and-spill and compaction

Long tool outputs, such as test logs, dependency installs and API dumps, fill the context window fast. Cutting out the middle of a log forever breaks debugging if the real stack trace sat in the cut section.

**Prune-and-spill** keeps a short slice in context (for shell commands, the tail where errors appear), writes the full output to disk, and leaves the file path and offset so the model can `grep` or `read` it back ([Pi dev notes](https://x.com/MaxForAI/status/2091056022551187579)). When total messages still cross a ceiling (commonly ~85% of the window), run **structured compaction**: compress older turns into a fixed schema (goal, decisions, changed files, open errors, next step) rather than loose prose. See [[context-compaction-and-retrieval|Context Compaction and Retrieval]] for the benchmarks and tier architecture, and [[retrieval-and-grounding|Retrieval and Grounding]] for searching external evidence.

## 4. Skills and instruction hygiene

A **skill** is a workflow instruction stored in a markdown file and loaded only when a task matches it. Without upkeep, skill folders collect duplicates and stale rules. Some harnesses cap the initial skill list. Codex caps it at **2% of the context window** (or 8,000 characters when window size is unknown), trimming descriptions and dropping skills past the limit ([skill drift audit](https://x.com/Voxyz_ai/status/2080731236029600077)).

Keep skills sharp with three practices:
- **Audit against real sessions**: compare kept skills (how you want to work) against past session transcripts (how you actually work) to find skipped steps and duplicates ([skill drift audit](https://x.com/Voxyz_ai/status/2080731236029600077), [auditing skills for newer models](https://x.com/daniel_mac8/status/2096305332435730590)).
- **Prefer compact outputs**: skills that emit small visual diagrams or structured plans beat walls of prose ([/show-me visual representations](https://x.com/dexhorthy/status/2087569590268391897)).
- **Use targeted review skills**: keep separate code-cleanup skills instead of overloading the base prompt ([anti-slop coding skills](https://x.com/juampitech/status/2091908660058333679)).

Read [[agent-skills|Agent Skills]] for progressive disclosure, skill packs, and pruning patterns.

## 5. Memory directories, scopes, and external state

Memory kept only inside conversation history decays whenever compaction runs. Production setups move durable facts into a structured `memory/` directory on disk that the agent reads and writes explicitly ([loops and memory directories](https://x.com/huxlab/status/2106027067527901393), [Harness Engineering for Self-Improvement](https://lilianweng.github.io/posts/2026-07-04-harness/)).

Separate memory by **scope** (who or what it applies to):
- **User scope**: preferences and habits for one person.
- **Agent scope**: procedural lessons and tool gotchas for one role.
- **Org or repo scope**: shared architecture, conventions, and policies ([Building Persistent Agents](https://www.langchain.com/blog/building-persistent-agents)).

For runs lasting days, store the entire goal, evidence, and next-step state machine outside the model window. See [[long-running-harness|Long-Running Agent Harness]] for how external state avoids drift over 200+ hour trajectories ([LoopX external state](https://x.com/huangruiteng/status/2083904257494024425)). When you need to track *why* a decision happened across people and policies, add a [[context-graphs|Context Graph]]. Read [[session-vs-memory|Session vs Memory]], [[concurrent-session-writes|Concurrent Session Writes]], and [[self-tuning-agents|Self-Tuning Agents]].

## Worked example: context pipeline with spill and compaction

This Python pipeline splits static and dynamic prompt blocks, spills oversized tool output to disk with a tail preview, compacts at 85% budget, and writes durable facts to a scoped memory directory.

```python
from pathlib import Path

def spill_if_large(text, spill_dir, call_id, max_chars=2000):
    if len(text) <= max_chars:
        return text
    path = Path(spill_dir) / f"{call_id}.log"
    path.write_text(text)
    tail = text[-max_chars:]
    return f"[spilled {len(text)} chars to {path}; tail follows]\n{tail}"

def build_context(static_blocks, dynamic_blocks, messages, token_limit):
    est_tokens = sum(len(m["content"]) for m in messages) // 4
    if est_tokens > int(token_limit * 0.85):
        summary = {"role": "user", "content": "STATE: " + messages[-1]["content"][:300]}
        messages = [summary]
    return {"system_cached": static_blocks, "system_dynamic": dynamic_blocks, "messages": messages}

def write_memory(mem_dir, scope, key, fact):
    target = Path(mem_dir) / scope / f"{key}.md"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(fact.strip() + "\n")
```

Run with a 10,000-character test log and `max_chars=2000`: `spill_if_large` writes the full log to `spill_dir/call_1.log` and returns the last 2,000 characters plus the file path. When `messages` crosses 85% of `token_limit`, `build_context` replaces old turns with a compact state block while keeping `system_cached` untouched so the KV-cache prefix stays valid.

> [!important]
> Treat the context window as a fast, expensive cache, not a database. Keep the prefix stable, spill raw tool output to disk, and store durable state in scoped files.

Related: [[agent-infra-and-harnesses|Agent Infrastructure and Harnesses]], [[paths/context-management-roadmap|Context Management Roadmap]], [[semantic-caching|Semantic Caching]].

## Sources

- [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)
- [The new rules of context engineering for Claude 5 models](https://x.com/trq212/status/2080710971228918066)
- [Summary of new context engineering rules](https://x.com/Voxyz_ai/status/2080760935455576540)
- [Pi dev notes on prune-and-spill compaction](https://x.com/MaxForAI/status/2091056022551187579)
- [Building Persistent Agents (LangChain)](https://www.langchain.com/blog/building-persistent-agents)
- [Code execution with MCP (Anthropic)](https://www.anthropic.com/engineering/code-execution-with-mcp)
- [Harness Engineering for Self-Improvement (Lilian Weng)](https://lilianweng.github.io/posts/2026-07-04-harness/)
- [Write loops and move memory to a directory](https://x.com/huxlab/status/2106027067527901393)
- [LoopX: 200+ hour agents with external state](https://x.com/huangruiteng/status/2083904257494024425)
- [Auditing skills against past sessions](https://x.com/Voxyz_ai/status/2080731236029600077)
- [Auditing skills and AGENTS.md](https://x.com/daniel_mac8/status/2096305332435730590)
- [/show-me: compact visual representations for coding agents](https://x.com/dexhorthy/status/2087569590268391897)
- [Anti-slop coding skills list](https://x.com/juampitech/status/2091908660058333679)
- [Building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)