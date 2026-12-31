---
title: Agent Skills
description: Skills and repository instruction files steer coding agents, and they work best short, routed, and pruned as models improve.
tags: [ai-infra]
date: 2026-10-26
---

A **skill** is a prompt stored as a markdown file, sometimes with bundled scripts, that an agent loads only for certain workflows. A repository instruction file such as `AGENTS.md` or `CLAUDE.md` applies to every task in that repository. Both shape what the agent does, and both cost context.

## Short descriptions, progressive disclosure

Each installed skill puts its name and description into the model's context, so the model knows when to use it. With too many skills, or descriptions that are too long, the harness starts shortening them and the model sees less of each. Descriptions can also contradict each other or oversell themselves, so the model loads instructions that don't help.

Keep a description as short as possible while making clear *when* to use it. "Use when writing a database migration" beats "use for anything database-related".

**Progressive disclosure** keeps reading cheap. For a skill with several workflows, make the root file a small router that points to supporting docs and scripts. The model learns where to look without reading what doesn't matter right now.

## Pruning the instruction file

Go through the repository instruction file line by line and ask: does every task still need this? Common problems:

- Asking for a full repo map before every edit wastes context on a typo fix.
- Rules written to push older models into running tests make newer models over-test.
- Strong "always ask first" wording makes a careful model stop when you'd have been happy for it to keep going.

Instead, allow specific safe workflows (say, a local test suite with throwaway fixtures) and **say what "done" means up front**. If the task includes running the result and fixing what fails, put that in the request.

Keep the root file to facts every session needs: build commands, conventions, project layout. Move multi-step procedures, and guidance for only one part of the codebase, into skills. Splitting a long file into imports keeps it tidy but saves no context, because imported files load together with the file that imports them.

| Put it in | When the guidance | Example |
|---|---|---|
| Repository instruction file | Applies to almost every task | Build and test commands |
| Skill | Applies to one workflow | How to run a migration |
| Task prompt | Applies to this run only | What "done" means for this task |

> [!important]
> Every always-loaded instruction is paid for on every turn. Route rarely needed guidance through skills, and re-audit after each model upgrade.

## Skills that produce artifacts

A skill can also define a whole output format. One writes implementation plans as HTML, in simple language with code snippets, open questions and mockups, and lints the result to catch common failures. Another turns a one-line idea into an interactive isometric machine whose moving parts behave like the concept: a queue as a marble run, a cache that forgets its oldest entry as a bookcase. One rule sits at the top of its instructions: "The object is the explanation." Chained skills are covered on [[software-factory|Software Factory]].

## Skill packs with one entry point

A pack can bundle dozens of skills behind a single "mode" skill. You start a task with the mode skill; it reads the request, picks a playbook (investigation, bug fix, perf, refactoring, feature, prototype and so on), and calls the other skills as steps need them. The rest are situational: small engineering principles as separate skills ("fix root causes", "prove it works", "subtract before you add"), plus utilities like TDD, technical writing, and prompt rewriters (see [[prompting-techniques|Prompting Techniques]]). The stated goal is less but better code, so several agents can run in parallel and still be trusted. Recipes that run several agents on one job, such as arena and swarm, are on [[parallel-agent-patterns|Parallel Agent Patterns]].

```mermaid
flowchart LR
  T[Task] --> M[Mode skill]
  M --> P{Pick playbook}
  P --> B[Bug fix]
  P --> R[Refactoring]
  P --> F[Feature]
  B & R & F --> S[Principle and utility skills as needed]
```

Mapping a large skill pack onto the software delivery lifecycle shows where skills help most and where they stop. For example, pstack groups stage skills across Design, Build, Test, and Deploy up to pull-request merge — leaving requirements planning and post-merge operations unbundled — while keeping cross-cutting skills (routers, catch-up summaries, writing, self-improvement, and small engineering principles) available at any stage. Keep a shared library small (roughly 100 skills at most) because every description competes for attention; when a newer model ships, switch off old skills and delete any that no longer improve the result (see [[self-improving-agent-loops|Self-Improving Agent Loops]]).

Related: [[long-running-harness|Long-Running Agent Harness]], [[prompting-techniques|Prompting Techniques]], [[self-improving-agent-loops|Self-Improving Agent Loops]].

## New rules for newer models and drift audits

Anthropic removed ~80% of Claude Code's system prompt for newer models with no drop on coding evals ([new rules of context engineering](https://x.com/trq212/status/2080710971228918066), [summary](https://x.com/Voxyz_ai/status/2080760935455576540)). Over-constraining a capable model creates conflicting instructions across system prompts, `CLAUDE.md`, and skills. Prefer **judgment over rigid rules**, **expressive tool interfaces over few-shot examples**, and **auto-memory** over stuffing every habit into the root instruction file.

Keep your skill library audited against reality. Codex caps its initial skills index at **2% of the context window** (or 8,000 characters when window size is unknown), trimming descriptions and dropping skills past that budget ([skill drift audit](https://x.com/Voxyz_ai/status/2080731236029600077)). Periodically compare kept skills against past session transcripts to remove duplicate skills, skipped steps, and stale workarounds. For clearer output without heavy HTML, use compact visual skills such as `/show-me` ([/show-me visual representations](https://x.com/dexhorthy/status/2087569590268391897)), and keep dedicated code-cleanup review skills separate from the base prompt ([anti-slop coding skills](https://x.com/juampitech/status/2091908660058333679)).

Related: [[context-management|Context Management]], [[paths/context-management-roadmap|Context Management Roadmap]].

## Sources

- [Auditing skills and AGENTS.md](https://x.com/daniel_mac8/status/2096305332435730590)
- [Rethinking skills and prompts for a new model](https://x.com/pvncher/status/2095991462416490862)
- [Claude Code memory files](https://code.claude.com/docs/en/memory)
- [Skill for HTML plans](https://x.com/trq212/status/2107192901537329354)
- [Anatomy skill](https://x.com/dingyi/status/2109163115627913394)
- [Anatomy, a skill for Claude Code](https://skills.wheresryan.sh/anatomy)
- [Recommendation of the pstack skill pack](https://x.com/yiqiangchen_/status/2125127894821400963)
- [pstack README](https://github.com/cursor/plugins/tree/main/pstack)
- [pstack visual skill map](https://erictechpro.github.io/super-board/pstack/)
- [pstack skill map post](https://x.com/indie_maker_fox/status/2134815122128527423)
- [The new rules of context engineering for Claude 5 models](https://x.com/trq212/status/2080710971228918066)
- [Summary of new context engineering rules](https://x.com/Voxyz_ai/status/2080760935455576540)
- [Auditing skills against past sessions](https://x.com/Voxyz_ai/status/2080731236029600077)
- [/show-me: compact visual representations for coding agents](https://x.com/dexhorthy/status/2087569590268391897)
- [Anti-slop coding skills list](https://x.com/juampitech/status/2091908660058333679)
