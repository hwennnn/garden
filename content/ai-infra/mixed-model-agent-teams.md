---
title: Mixed-Model Agent Teams
description: How to run coding agents from different model families as one team, with fixed roles, a shared charter, complete handoff briefs and cross-family review.
tags: [ai-infra]
date: 2026-11-24
---

A mixed-model agent team is a set of coding agents from different model families that work on one codebase, each in a fixed role. Instead of picking one "best" model and copy-pasting context between chat windows, you give each model the job it is suited for and let them hand work to each other ([source](https://x.com/0xCodez/status/2124586834072330269)).

The pieces that make it work are a control plane that runs every vendor's agent with shared threads, git worktrees and permissions, a charter every agent reads, and a fixed format for every handoff.

## Roles

```mermaid
flowchart LR
  D[dispatcher: always on] -->|files tasks| L[lead]
  L -->|brief| B1[builder: own worktree]
  L -->|brief| B2[builder: own worktree]
  B1 --> R[playtester: other model family, read-only]
  B2 --> R
  R -->|bug reports, max 3 rounds| L
  L -->|brief| C[copywriter: docs only]
  L --> H[human: merge]
```

- **Lead.** Writes the spec, splits the work, and takes the hardest slice. Uses the strongest model.
- **Builders.** One slice each, one worktree each. A cheaper model works here.
- **Playtester.** Read-only. Reports bugs and never fixes them.
- **Copywriter.** Touches only docs, README, changelog and UI strings. The cheapest model is fine.
- **Dispatcher.** An always-on agent that watches where work comes from and files clean tasks. It never merges and never deploys.

## The charter and the brief

A child agent starts with your prompt and nothing else. It does not see the parent's history, so every handoff must be a complete brief. Put the team rules in one charter file at the repo root and point each agent's own instruction file (such as AGENTS.md) at it. A sample charter sets these rules:

- Every handoff uses the brief format.
- A task is done only when its "done when" check passes.
- At most 3 review rounds, and at most 4 agent-to-agent handoffs without a human.
- Never touch `.env*`, migrations or CI config without asking the human.

The brief has seven fields. This one goes to the copywriter:

```text
BRIEF FOR: @neon
ROLE:      copywriter
GOAL:      Update README.md, CHANGELOG.md and UI strings for this feature.
CONTEXT:   SPEC.md, the final diff. Tone: short sentences, no jargon, no hype.
DONE WHEN: every new user-facing string has copy, and the changelog entry
           says what changed and why a user should care, in 3 lines or less.
DO NOT:    touch anything outside docs/, README.md, CHANGELOG.md, src/i18n/.
RETURN:    edited files and the changelog entry.
```

## Why review across families?

A reviewer from the same model family shares the builder's blind spots. A model from another family is more likely to catch what the builder missed. Cap the review loop at 3 rounds; after that it is a human call. See [[delegating-to-agents|Delegating to Agents]] for more on reviewing agent work.

## Gotchas

### The read-only reviewer edits code
**Symptom:** the playtester "fixes" a bug instead of reporting it.

**Cause:** read-only is a promise in the prompt, not a lock. Nothing enforces it.

**Fix:** say it in the prompt and run the reviewer in a supervised permission mode, so edits need approval.

### Parallel agents overwrite each other
**Symptom:** two agents change the same files and one loses its work.

**Cause:** more than one writer in the same checkout.

**Fix:** keep one writer on the main checkout and give truly independent tasks their own worktree. Pick a permission mode per role, and lower it on new threads if they default to full access.

### The machine slows to a crawl with many agents
**Symptom:** swap keeps growing as you open more agent sessions.

**Cause:** each session starts its own copy of every local MCP server, so the cost multiplies with every thread. One laptop with 24 GB of memory hit 371 MCP processes and 11 GB of swap with 19 sessions open. Servers started through `npx` also keep an idle npm parent process of 74 to 134 MB ([source](https://smaje.net/blog/t3-code-macbook-setup)).

**Fix:** use a CLI where one exists (`gh`, `kubectl`), connect to remote servers over HTTP directly, and enable local servers only in the projects that need them.

> [!important]
> Write every handoff as if the receiving agent knows nothing, because it doesn't.

Related: [[agent-team-setup|Coding Agents Across a Team]], [[router-worker-agents|Router and Worker Agents]], [[always-on-agents|Always-On Agents]], [[agent-terminals|Terminals for Coding Agents]].

## Sources

- [Building agent teams with frontier models from several vendors](https://x.com/0xCodez/status/2124586834072330269)
- [A multi-agent team setup, summarized](https://x.com/0xMovez/status/2124889339444297905)
- [Parallel coding agents on one MacBook](https://smaje.net/blog/t3-code-macbook-setup)
- [Each session starts its own copy of every stdio MCP server](https://github.com/pingdotgg/t3code/issues/38534)
