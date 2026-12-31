---
title: Minimal Software Factory (Worked Example)
description: A small, runnable four-role software factory (planner, worker, checker, improver) with git worktree isolation, blind review and bounded rework.
tags: [ai-infra, engineering-practice]
date: 2026-12-24
---

A **minimal software factory** is an automated pipeline that turns bug reports into tested pull requests using four separate roles. A **planner** turns an issue into a small task file, a **worker** edits code in an isolated **git worktree** (its own checkout folder so parallel edits never collide), a **checker** tests the code **diff** (the line-by-line change) blind without seeing the worker's reasoning, and an **improver** turns repeated failures into permanent repo checks.

Picture a ticket that says "fix rounding on tax receipts." The planner writes `task.json` naming the exact test command, the worker fixes the bug on its own branch, the checker runs the test suite cold, and if it fails twice for the same missing type check, the weekly improver adds a lint rule.

```mermaid
flowchart LR
  T[Issue] --> P[1 - Planner: task.json]
  P --> W[2 - Worker: isolated worktree]
  W --> C[3 - Blind Checker: tests + diff review]
  C -- fail, round <= 3 --> W
  C -- fail, round > 3 --> H[Escalate to human]
  C -- pass --> M[Open PR / Merge queue]
  M --> I[4 - Weekly Improver: lints and tests]
```

## The four roles and their boundaries

| Role | Sees | Can write | Why the boundary matters |
|---|---|---|---|
| **Planner** | Issue + repo map | `task.json` | Caps scope and names the proof command up front |
| **Worker** | `task.json` + own worktree | Branch commits | Holds only a read token; cannot merge or edit CI |
| **Checker** | Original issue + `git diff` | `verdict.json` | Blind to worker chat, so it cannot be talked into passing |
| **Improver** | Last week's failed verdicts | PR with lint/test | Shifts repeated failures into deterministic checks |

Giving each worker its own git worktree follows [[agent-engineering-principles|Separate Before Serializing Shared State]]: two concurrent tickets never fight over the same checkout.

## Handoff contracts

The orchestrator stores state as plain JSON files beside the git host so any crashed runner can be replaced:

```json
{
  "id": "issue-42",
  "goal": "Reject empty titles in POST /notes with HTTP 400",
  "verify_cmd": "npm test -- notes.test.ts",
  "max_rounds": 3
}
```

The checker returns `{"pass": false, "findings": ["POST /notes with spaces-only title returned 201"]}` after running `verify_cmd` and inspecting only the diff.

## The orchestration loop

The loop below runs locally or on a CI runner. It isolates each task in a fresh worktree, caps rework at three rounds to prevent infinite agent-vs-reviewer loops, and escalates cleanly when stuck:

```bash
#!/usr/bin/env bash
set -euo pipefail
ID="$1"; WT="/tmp/factory-$ID"
git worktree add -B "factory/$ID" "$WT" origin/main
trap 'git worktree remove --force "$WT" || true' EXIT

for round in 1 2 3; do
  run-worker "$WT" "tasks/$ID.json" "verdicts/$ID.json"
  git -C "$WT" diff origin/main > "/tmp/$ID.patch"
  if run-blind-checker "$WT" "tasks/$ID.json" "/tmp/$ID.patch" > "verdicts/$ID.json"; then
    git -C "$WT" push -u origin "factory/$ID"
    gh pr create --head "factory/$ID" --title "Fix $ID" --body-file "verdicts/$ID.json"
    exit 0
  fi
done
echo "ESCALATE $ID: exceeded 3 rounds" >&2 && exit 1
```

## Closing the loop with the improver

Once a week, the **improver** reads every `verdict.json` that failed on round 1. Any mistake class that appeared at least twice becomes a pull request adding a type constraint, custom lint rule or regression test ([[make-mistakes-impossible|Make Repeated Mistakes Impossible]]). Over time, the worker hits fewer review rounds and spends fewer tokens.

## Guardrails before you scale

- **Read-only sandbox tokens.** Workers never hold deploy keys, billing credentials or push rights to `main`.
- **Human gates on high-risk paths.** Auth, billing, schema drops and public releases require human approval with a clear recommendation.
- **Proof before review.** The checker fails any fix that lacks a test failing on the old code ([[checks-that-can-fail|Checks That Can Fail]]).

> [!important]
> Start with one narrow ticket class (such as small bug fixes with deterministic tests) before widening the factory to features.

Related: [[software-factory|Software Factory]], [[ai-code-review-pipeline|AI Code Review Pipeline]], [[verification-skill|Verification Skill]], [[self-improving-agent-loops|Self-Improving Agent Loops]].

## Sources

- [Practices from a running software factory](https://x.com/pranshgupta54/status/2117232219886678236)
- [Testing, worker and QA agents in a small-fix factory](https://x.com/tonychang430/status/2118021727405920767)
- [Separate Before Serializing Shared State (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md)
- [Prove It Works (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-prove-it-works/SKILL.md)
