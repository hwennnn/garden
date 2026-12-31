---
title: Make Repeated Mistakes Impossible
description: Find the mistakes people and agents keep making in a repo, then block each one with architecture, types, a lint or a test instead of a written rule.
tags: [engineering-practice]
date: 2026-12-24
---

Making a mistake impossible means changing the repository so buggy code cannot compile or pass **CI (Continuous Integration)**, instead of writing a warning in a markdown doc. For example, if agents keep importing an internal database helper directly, add a **lint rule** (an automated static code check) that fails the build and prints the exact public helper to import instead. A paragraph in a doc is easy for a coding agent to skip. A lint rule that fails the build is not ([source](https://x.com/smerftv/status/2124530327896957355)). Whenever you catch yourself correcting an agent for the same fault twice, shift the check left into the codebase ([source](https://x.com/poteto/status/2134680206749352047)).

Assume every contributor is an agent that sees only the files it opened, copies the nearest example and takes the shortest path that compiles. Design the repo so a change that looks right from one file is right for the whole repo.

## Where to look first

Start with the mistakes that already happened. Group them into classes; a class counts once it has occurred twice:

- recent commits and reverts
- past bug fixes and review comments
- agent instruction files and comments explaining workarounds

## Pick the strongest fix

For each repeated mistake class, escalate from the strongest layer down and stop at the first one that works:

```mermaid
flowchart LR
  A[1 - Architecture] --> T[2 - Types & Lints]
  T --> X[3 - Behavior Tests]
  X --> D[4 - Docs & Rules last]
```

1. **Eliminate it with architecture.** Give each piece of state one owner and each task one supported way. Hide internals so the wrong import fails, replace hand-synced lists with one source of truth, and delete dead code an agent might copy.
2. **Enforce it with types or a lint.** Make illegal states unrepresentable. If bad code still compiles, add a lint or CI check whose error names the exact file, type or function to use instead. If the bad pattern already exists widely, fail only when a diff adds new instances.
3. **Test the behavior.** Fix or delete tests that stay green when behavior breaks or fail on internal refactors ([[tests-that-guard-nothing|Tests That Guard Nothing]]). For concurrency or state-machine bugs, add a formal model that replays the past bug in CI ([[formal-verification|Formal Verification]]).
4. **Write docs or agent rules last.** Use prose only for judgment calls no tool can check.

## Keep a rule-to-enforcement table

In your repo's agent instructions, keep a short table pairing each rule with the check that enforces it. When you correct an agent, fix the bug and add the rule. If the rule was already in the table with nothing enforcing it, that is a repeat: upgrade it to a type, lint or test in the same PR. Delete a rule once the mistake is structurally impossible.

## Prove the check and make it a routine

Ship one verifiable commit per mistake class. Before trusting a new check, prove it fails on a real past mistake, and run the same command locally and in CI ([[checks-that-can-fail|Checks That Can Fail]]). Any inline exception should name a reason, an expiry date and a human approval.

A recurring gardener job can run this loop on a schedule: scanning recent PRs for recurring weeds and turning each one into a deterministic check so the codebase gets cheaper and safer for agents over time ([source](https://x.com/poteto/status/2129302748898484386)).

> [!important]
> Turn each repeated mistake into something the build rejects, prove it catches the old bug, and delete the prose rule once code enforces it.

Related: [[agent-engineering-principles|Agent Engineering Principles]], [[agent-friendly-codebase|Agent-Friendly Codebase]], [[code-review|Code Review]].

## Sources

- [correct skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/correct/SKILL.md)
- [Shift left whenever you correct an agent](https://x.com/poteto/status/2134680206749352047)
- [A prompt for making repeated mistakes impossible](https://x.com/RayFernando1337/status/2124222002076733869)
- [Rules as code, not text](https://x.com/smerftv/status/2124530327896957355)
- [A codebase gardener that turns weeds into rules](https://x.com/poteto/status/2129302748898484386)
