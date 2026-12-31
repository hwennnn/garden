---
title: Agent Engineering Principles
description: Practical engineering principles for working with coding agents, grouped into core habits, architecture, verification, delegation and structural fixes.
tags: [engineering-practice, ai-infra]
date: 2026-12-24
---

**Agent engineering principles** are short, enforceable rules that keep coding agents from drifting, guessing, or piling up complexity. Good engineering habits matter even more for agents, because an agent hits every sharp edge in a repository dozens of times a day.

For example, if an agent needs to rename a field across 40 files, asking it to edit files by hand invites typos. Writing a small **codemod** (an automated script that rewrites source files) and running the test suite against the real output is faster and provable.

The workflow behind the public [pstack skill pack](https://github.com/cursor/plugins/tree/main/pstack/skills) organizes these habits into five groups: core engineering, architecture, verification, delegation and meta-rules.

```mermaid
flowchart TD
  W[Work to do] --> C{Non-trivial or repeated?}
  C -->|yes| L[Build the lever: script or codemod]
  C -->|no| S[Sequence into verifiable units]
  L --> V[Prove it works on the real artifact]
  S --> V
  V --> F{Failed or corrected twice?}
  F -->|yes| E[Encode lesson in structure: type, lint, test]
  F -->|no| D[Ship small green commit]
```

## Core habits

- **Laziness protocol.** Bias toward deletion and the smallest diff that solves the problem. Refuse extra wrappers, layers or compatibility shims unless they earn their keep.
- **Subtract before you add.** Remove dead code and legacy paths before reshaping a module, so agents cannot copy old patterns.
- **Build the lever.** For any non-trivial change, write the smallest script, codemod or check that does or proves the work instead of editing by hand. Do one unit manually, then prove the tool on that same unit.
- **Attack the premise.** If two fixes that share one assumption both fail the same check, stop patching. Write the assumption down and test it directly.
- **Exhaust the design space.** On a novel interface or architecture with no clear precedent, build two or three rough competing prototypes and compare them before committing.

## Architecture

- **Model the domain.** Replace scattered `if` chains with a state machine, typed table or explicit boundary so the structure carries the rules.
- **Type system discipline.** Make illegal states unrepresentable, brand primitives and parse untrusted data at system boundaries ([source](https://x.com/poteto/status/2114626630429913383)).
- **Make operations idempotent.** Commands, migrations and agent loops crash and retry; design every step so rerunning it converges to the same end state.
- **Separate before serializing shared state.** When parallel workers touch the same file, branch or key, give each worker its own file or git worktree and merge on read. Use locks only when one shared write target is a real invariant.

## Verification

- **Prove it works.** Check the real running artifact directly. File timestamps, cached output, self-reports and "it compiles" are proxies, not proof ([[verification|Verification]]).
- **Fix root causes.** Trace every bug to the first place the system made a wrong decision. Adding a guard or retry for a state that should never exist hides the fault.
- **Sequence verifiable units.** Break multi-step work into brackets: known-good state, one change, run the check, proceed. Land the failing test before the fix.
- **Test behavior, not implementation.** A test should fail when observable behavior breaks and keep passing when internals change ([[tests-that-guard-nothing|Tests That Guard Nothing]]).
- **Explain the number.** Before benchmarking or running an eval, write down the decision threshold and noise floor. After measuring, ask "why not double?" and find the real limiter from a profile, not a guess.

## Delegation and meta-rules

- **Guard the context window.** Route large logs, wide searches and parallel checks to fresh subagents and return compact summaries to the main thread.
- **Never block on the human.** On reversible work, run the experiment or prototype and present the result instead of asking permission at every fork.
- **Encode lessons in structure (shift left).** Whenever you correct an agent for the same mistake twice, turn the lesson into a type, lint, test or script ([source](https://x.com/poteto/status/2134680206749352047)). Written rules are temporary patches until deterministic checks or better models replace them ([source](https://x.com/poteto/status/2130075631274623336)).

> [!important]
> Your codebase is the shared memory for every person and agent on the team. Put standards in types, lints and checks rather than prose.

Related: [[judgment-to-determinism|From Agent Judgment to Determinism]], [[make-mistakes-impossible|Make Repeated Mistakes Impossible]], [[agent-friendly-codebase|Agent-Friendly Codebase]].

## Sources

- [pstack skills repository](https://github.com/cursor/plugins/tree/main/pstack/skills)
- [poteto-mode principles overview](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md)
- [Shift left whenever you correct an agent](https://x.com/poteto/status/2134680206749352047)
- [Concrete deterministic techniques for agent outcomes](https://x.com/poteto/status/2130046873268334977)
- [Types and feedback in agent-friendly codebases](https://x.com/poteto/status/2114626630429913383)
