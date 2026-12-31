---
title: LLM Knowledge Bases and Second Brains
description: A beginner-friendly guide to building a Git-backed Markdown knowledge base that an AI agent compiles, links, queries, and lints for you over time.
tags: [ai-infra]
date: 2026-12-24
---

An **LLM knowledge base** (often called an AI **second brain**) is a folder of plain Markdown notes where you drop raw sources — articles, meeting transcripts, PDFs, voice notes — and an AI agent compiles them into clean, interlinked wiki pages that stay up to date.

This matters because most personal note vaults die the same way: you save hundreds of bookmarks and highlights, never link them, and every new AI chat starts from zero. Moving the filing and cross-linking work to an agent turns saved material into a compounding reference ([Karpathy on LLM knowledge bases](https://x.com/karpathy/status/2039805659525644595), [Karpathy-style second brain manual](https://x.com/0xMoysei/status/2070654109829537937)).

**Small concrete example:** Suppose you read five articles on Postgres indexing and take rough notes during a team meeting. You drop those six files into a `raw/` folder. Your agent reads them, creates or updates concept pages in `wiki/` with backlinks, extracts action items, and leaves the original `raw/` files untouched. Next week, when you ask a question, the agent reads the compiled `wiki/` index instead of re-reading raw transcripts from scratch.

## The two-layer architecture: `raw/` vs `wiki/`

```mermaid
flowchart LR
  In[Clips, PDFs, Voice & Meeting Notes] --> Raw[raw/: owned by you, read-only for agent]
  Raw --> Compile[LLM Agent Compiles & Links]
  Compile --> Wiki[wiki/: owned by agent, linked .md pages]
  Wiki --> QA[Q&A, Briefs, Slides, Charts]
  QA -->|file good outputs back| Wiki
  Wiki --> Lint[Periodic LLM Health Checks]
  Lint --> Wiki
```

Separating ownership prevents an agent from overwriting your original evidence:

- **`raw/` belongs to you**: web clips (for example, saved as Markdown with local images via an Obsidian Web Clipper), meeting transcripts, and voice notes. The agent reads `raw/` but never edits it.
- **`wiki/` belongs to the agent**: summaries of each source, concept pages, backlinks, and lightweight index files. Instead of relying on **RAG** (Retrieval-Augmented Generation, which slices text into isolated chunks and searches them by vector similarity at query time), the agent compiles sources once into linked pages and reads its own index files. At personal or small-team scale (roughly 100–500 pages, or ~400k words), well-maintained index files let the model find related notes cleanly without vector database infrastructure ([Karpathy](https://x.com/karpathy/status/2039805659525644595), [persistent knowledge base guide](https://x.com/0xkkai/status/2082496647951491295)).

Start with 10 high-signal sources, not 10,000, so you can see how the agent links concepts before scaling up ([second brain manual](https://x.com/0xMoysei/status/2070654109829537937)).

## Guardrail files: Git, `facts.md`, and `voice.md`

Three small files keep a knowledge base accurate and safe to automate ([AI-first knowledge base setup](https://x.com/gregisenberg/status/2121331227009364340)):

1. **Put the whole vault in Git**: every agent edit becomes a reviewable commit, so a bad rewrite can be reverted in one command.
2. **Keep a `facts.md` file**: list verified truths (names, numbers, definitions, decisions) that agents are allowed to state. Grounding on a canonical facts file cuts down invented claims.
3. **Keep a `voice.md` file and a top-level `AGENTS.md`**: store examples of writing you like, examples you dislike, and words to avoid in `voice.md`, and put three rules at the top of `AGENTS.md` — read the index before any task, never edit `raw/`, and always date new entries.

## Visual frontend + CLI agent loops

A practical setup pairs **Obsidian** (a local Markdown editor that renders backlinks, graphs, and slide decks) as the human viewing frontend with a **CLI agent** that reads and edits the folder from the terminal ([Obsidian + Claude second brain](https://x.com/0xwhrrari/status/2063231716974584157), [Karpathy](https://x.com/karpathy/status/2039805659525644595)):

- **Daily & weekly workflows**: run a morning brief over recent daily notes and open tasks, turn rough meeting notes into structured decisions and owners, process new clips into research notes with contradictions and follow-up questions, and generate a Friday weekly review ([Obsidian + Claude setup](https://x.com/0xwhrrari/status/2063231716974584157)).
- **File outputs back into the wiki**: when a Q&A session produces a useful comparison, diagram, or slide deck, save it back into `wiki/` so future queries benefit from past work ([Karpathy](https://x.com/karpathy/status/2039805659525644595)).
- **Periodic LLM linting**: ask the agent to audit `wiki/` for contradicting facts, orphan notes with no backlinks, stale numbers, and missing concept pages ([Karpathy](https://x.com/karpathy/status/2039805659525644595)).

## Markdown vault vs hosted memory APIs

| Approach | How it stores memory | Best fit | Trade-off |
|---|---|---|---|
| Git-backed Markdown vault (`raw/` + `wiki/`) | Plain local `.md` files + index | Personal research, team handbooks, durable transparent notes | Needs a simple ingest/lint loop; human-readable and zero lock-in |
| Dedicated agent memory API | Managed vector + graph store via API | Multi-session production agents needing automatic programmatic recall | Fast API integration, but harder to inspect or version by hand ([memory API shift](https://x.com/DhravyaShah/status/2098212180831473840)) |

> [!important]
> Keep `raw/` read-only for your agents and version the whole folder in Git. When source material and compiled summaries stay separate, you can re-compile or fix mistakes without ever losing the original evidence.

Related: [[coding-agent-setup-and-permissions|Coding Agent Setup, Config, and Permissions]], [[context-compaction-and-retrieval|Context Compaction and Retrieval]], [[paths/llm-knowledge-bases|LLM Knowledge Bases Roadmap]].

## Sources

- [LLM Knowledge Bases (Andrej Karpathy)](https://x.com/karpathy/status/2039805659525644595)
- [Karpathy-inspired second brain manual (raw vs wiki)](https://x.com/0xMoysei/status/2070654109829537937)
- [How I set up Obsidian + Claude as my second brain](https://x.com/0xwhrrari/status/2063231716974584157)
- [AI-first personal and company knowledge base setup](https://x.com/gregisenberg/status/2121331227009364340)
- [Persistent second brain workflow](https://x.com/0xkkai/status/2082496647951491295)
- [Focusing on memory APIs for agents](https://x.com/DhravyaShah/status/2098212180831473840)
