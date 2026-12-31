---
title: LLM Knowledge Bases Roadmap
description: "A beginner-to-advanced 4-stage path (Stage 0 to Stage 3) for building a Git-backed Markdown second brain that an AI agent compiles, links, queries, and lints."
tags: [roadmap, ai-infra]
date: 2026-12-24
---

An LLM knowledge base turns scattered articles, meeting notes, and voice memos into a living Markdown wiki that an agent maintains for you. Follow Stages 0 through 3 in order; each stage pairs reading with a concrete hands-on project and a check to confirm it works.

```mermaid
flowchart TD
  S0[Stage 0: Markdown, Git & Terminal Basics] --> S1[Stage 1: Two-Layer raw/ and wiki/ Vault]
  S1 --> S2[Stage 2: Guardrails, Facts File & Daily Loops]
  S2 --> S3[Stage 3: Q&A Outputs, Linting & Local Search]
```

Related roadmaps: [[paths/coding-agents-and-environments|Working with Coding Agents]], [[paths/ml-and-ai-infra|ML and AI Infra]].

## Stage 0: Prerequisites (Markdown, Git, and CLI basics)

**What to learn:** Plain Markdown headings and wikilinks, basic Git commits and diffs so you can revert bad agent edits, and running a CLI agent inside a local folder.

- [ ] [[os-networking/processes-and-threads|Processes and Threads]]: how local tools and scripts run on your machine
- [ ] [[ai-infra/coding-agent-environments|Coding Agent Dev Environments]]: how CLI agents interact with local files and folders

**Hands-on project — Versioned notes folder:** Create a local folder initialized with `git init`, add three short Markdown notes linking to each other, commit them, edit one, and inspect `git diff`.

**You're done when:** You can view your note folder in Obsidian (or any Markdown editor) and revert an unwanted edit with Git in under 30 seconds.

## Stage 1: Two-layer `raw/` and `wiki/` architecture

**What to learn:** Separating immutable source material (`raw/`) from agent-compiled summaries and concept pages (`wiki/`), and starting small with 10 high-value sources.

- [ ] [[ai-infra/llm-knowledge-bases|LLM Knowledge Bases and Second Brains]]: `raw/` vs `wiki/`, compiling once into linked Markdown, and why index files beat naive chunked RAG at personal scale

**Hands-on project — First 10-source compiled wiki:** Clip 10 articles or papers into `raw/` (with local images if relevant). Ask a CLI agent to compile an `index.md`, one summary per source, and 3–5 concept pages in `wiki/` with backlinks — without modifying anything in `raw/`.

**You're done when:** `git status` shows zero edits inside `raw/`, every concept page in `wiki/` links back to its original source, and you can answer a cross-source question by letting the agent read `wiki/index.md`.

## Stage 2: Guardrails, `facts.md`, `voice.md`, and daily loops

**What to learn:** Preventing hallucinations with a canonical `facts.md`, controlling style with `voice.md`, routing instructions via `AGENTS.md`, and automating morning briefs and meeting cleanup.

- [ ] [[ai-infra/llm-knowledge-bases|LLM Knowledge Bases and Second Brains]]: `facts.md`, `voice.md`, Obsidian + CLI workflows (morning brief, meeting cleanup, weekly review)
- [ ] [[ai-infra/coding-agent-setup-and-permissions|Coding Agent Setup, Config, and Permissions]]: writing a short `AGENTS.md` router and reusable skills

**Hands-on project — Daily brief and meeting-cleanup loop:** Add `AGENTS.md`, `facts.md`, and `voice.md` to your vault root. Run a morning brief over your last three daily notes and convert one raw meeting transcript into decisions, owners, and deadlines linked to project pages.

**You're done when:** Every claim in the agent's brief traces to a real note or `facts.md`, every new entry is dated automatically, and the whole update lands as one clean Git commit.

## Stage 3: Filing Q&A outputs, periodic linting, and local search

**What to learn:** Saving valuable Q&A outputs back into `wiki/`, running LLM health checks for contradictions and orphan pages, and knowing when to add a small local CLI search tool or a hosted memory API.

- [ ] [[ai-infra/llm-knowledge-bases|LLM Knowledge Bases and Second Brains]]: filing outputs back, LLM linting, Markdown vault vs hosted memory APIs
- [ ] [[ai-infra/context-compaction-and-retrieval|Context Compaction and Retrieval]]: how retrieval scales once a vault outgrows a single index file

**Hands-on project — Wiki linter and Q&A compounding:** Run a weekly lint prompt over `wiki/` that flags contradicting numbers, orphan notes with zero incoming links, and missing concept pages. Then ask one deep research question, save the resulting Markdown synthesis into `wiki/`, and add it to `wiki/index.md`.

**You're done when:** Your linter catches at least one real gap or stale link, and a follow-up question in a brand-new session finds and builds on the synthesis you filed back.
