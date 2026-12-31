---
title: Session vs Memory
description: A session is one conversation's history. Memory is the small set of facts an agent keeps across conversations. They need different storage and different rules.
tags: [ai-infra]
date: 2026-12-07
aliases: [agent memory design]
---

A **session** is the saved history of one conversation. **Memory** is the set of facts an agent keeps across conversations. A session answers "what did we just say?" Memory answers "what should I still know tomorrow?"

LangChain's docs draw the same line. Short-term memory is scoped to a thread and tracks the ongoing conversation. Long-term memory stores data across sessions and is shared across threads ([memory overview](https://docs.langchain.com/oss/python/concepts/memory)). Claude Code makes it concrete: every session starts with a fresh context window, and instruction files and auto memory carry knowledge across sessions ([how Claude remembers your project](https://code.claude.com/docs/en/memory)).

## Session vs memory

| | Session | Memory |
|---|---|---|
| Holds | Every message, tool call and result in one conversation | Chosen facts, preferences and lessons |
| Belongs to | One conversation ID | A user, a project or an organization |
| Written | Automatically, after every turn | On purpose, by the model or a background job |
| Read | Whole history, loaded every turn | Only the facts relevant to the current task |
| Lifetime | Until the conversation ends | Until someone updates or deletes it |
| Grows | Every turn, so it needs [[context-compaction-and-retrieval|compaction]] | Slowly, so it needs pruning |

The session is the log. Memory is the notebook. [[state-context-and-memory|State Context and Memory]] explains how both feed the next model call.

```mermaid
flowchart LR
  S[Session: full history of this chat] -->|compact and select| C[Context for the next call]
  M[Memory: durable facts] -->|recall what is relevant| C
  C --> Model[Model]
  Model -->|new messages| S
  Model -->|remember or forget| M
```

For the deeper storage split—episodic, semantic, and procedural stores, MemGPT paging, consolidation pipelines, and forgetting—see [[agent-memory-architecture|Agent Memory Architecture]].

## How to design memory

Answer five questions before writing code.

**What kind of memory?** LangChain splits it into three types. Semantic memory stores facts, such as a user's preferences. Episodic memory stores experiences, such as past actions, often used as few-shot examples. Procedural memory stores rules, which in practice means the agent's instructions ([memory overview](https://docs.langchain.com/oss/python/concepts/memory)).

**One profile or many notes?** A profile is a single document you keep rewriting. It can lose details as it grows. A collection of small notes is easier to extend and tends to give better recall, but the agent must then update or delete old notes ([memory overview](https://docs.langchain.com/oss/python/concepts/memory)).

**When is it written?** On the hot path, the agent decides to remember something before it replies. In the background, a separate job turns finished conversations into memories ([memory overview](https://docs.langchain.com/oss/python/concepts/memory)).

**How is it read?** Loading everything into every prompt wastes context. Anthropic's memory tool instead lets the model check a memory directory first and read files on demand, which keeps the active context small ([memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)). MemGPT took the idea further, moving data between a small working context and larger storage the way an operating system pages memory to disk ([MemGPT](https://arxiv.org/abs/2310.08560)).

**Who owns the storage?** That tool is client-side: the model asks for file operations and your application runs them against storage you control ([memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)). Key each memory to one user.

## A simple implementation

The store below is a JSON file of key-value facts. A key makes an update replace the old fact, so memory doesn't pile up contradictions.

```python
class Memory:
    def __init__(self, path):
        self.path = pathlib.Path(path)
        self.facts = json.loads(self.path.read_text()) if self.path.exists() else {}

    def remember(self, key, fact):
        self.facts[key] = fact  # same key replaces the old fact
        self.path.write_text(json.dumps(self.facts, indent=1))

    def forget(self, key):
        self.facts.pop(key, None)
        self.path.write_text(json.dumps(self.facts, indent=1))

    def recall(self, query):
        words = set(query.lower().split())
        return [f for k, f in self.facts.items() if words & set(f"{k} {f}".lower().split())]
```

Expose `remember` and `forget` as tools, as in [[minimal-coding-agent|a minimal coding agent]]. Before each model call, put the recalled facts into the system prompt:

```python
def build_system(base, memory, user_text):
    facts = memory.recall(user_text)
    return base + ("\nKnown facts:\n" + "\n".join("- " + f for f in facts) if facts else "")
```

Word overlap is the simplest recall. Real systems swap in embedding search, as LangGraph's store does with semantic search plus filters ([memory overview](https://docs.langchain.com/oss/python/concepts/memory)). The shape stays the same.

To test it, start a second conversation with an empty history and a fresh `Memory` loaded from the same file. The saved fact should show up in the system prompt, not in the messages. An unrelated question should recall nothing, and saving under the same key should replace the old fact.

## Memory directories and scopes

Memory stored only inside conversation history decays as soon as compaction runs, and stuffing every lesson into one monolithic instruction file creates bloat. A cleaner pattern moves durable facts into a structured `memory/` directory on disk that the agent reads and writes explicitly ([loops and memory directories](https://x.com/huxlab/status/2106027067527901393), [Harness Engineering for Self-Improvement](https://lilianweng.github.io/posts/2026-07-04-harness/)).

Partition that store by **scope** so facts do not leak across boundaries: **user scope** for personal preferences, **agent scope** for role-specific procedures and tool gotchas, and **org or repo scope** for shared conventions ([Building Persistent Agents](https://www.langchain.com/blog/building-persistent-agents)). Run periodic consolidation to merge duplicates and prune stale entries instead of appending forever. See [[context-management|Context Management]] for how memory fits alongside prefix caching and compaction.

## Gotchas

### The agent ignores a saved fact
**Symptom:** The fact is saved in memory, but the agent breaks it anyway.

**Cause:** Memory is context, not enforcement. Claude Code's docs say instruction files are read as context and are not enforced configuration. To block an action regardless of what the model decides, they point to a hook ([memory docs](https://code.claude.com/docs/en/memory)).

**Fix:** Put hard rules in code, such as [[agent-guardrails|guardrails]]. Use memory for preferences.

### A secret ends up in memory
**Symptom:** A token or personal detail shows up in a memory file.

**Cause:** The model chose to save it. Claude usually declines to write sensitive information to memory files, but the docs advise stripping it in your own handler for stronger guarantees ([memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)).

**Fix:** Check every write before it lands, and restrict paths to the memory directory.

### A summary replaces the exact fact
**Symptom:** The agent remembers "the user wanted a cheap flight" but not the $400 limit.

**Cause:** A summary dropped the number.

**Fix:** Keep exact values as their own memory entries. [[state-context-and-memory|State Context and Memory]] lists what to keep verbatim.

> [!important]
> Don't copy a whole session into memory. Save the few facts that will matter next time, under keys you can update.

## Sources
- [Memory overview (LangChain)](https://docs.langchain.com/oss/python/concepts/memory)
- [Memory tool (Anthropic)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool)
- [How Claude remembers your project](https://code.claude.com/docs/en/memory)
- [Sessions (OpenAI Agents SDK)](https://openai.github.io/openai-agents-python/sessions/)
- [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560)
- [Write loops and move memory to a directory](https://x.com/huxlab/status/2106027067527901393)
- [Building Persistent Agents (LangChain)](https://www.langchain.com/blog/building-persistent-agents)
- [Harness Engineering for Self-Improvement (Lilian Weng)](https://lilianweng.github.io/posts/2026-07-04-harness/)
