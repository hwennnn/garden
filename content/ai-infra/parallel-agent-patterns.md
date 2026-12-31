---
title: Parallel Agent Patterns
description: Four ways to put several coding agents on one job (hillclimb, arena, swarm and interrogate), their exact phases, and when each one is worth its token cost.
tags: [ai-infra]
date: 2026-12-24
---

Parallel agent patterns are fixed recipes for running more than one coding agent at the same time on a single job. For example, instead of asking one agent to optimize a slow SQL query, you run three agents on separate branches and keep only the version whose benchmark is fastest. Each recipe answers a different question: how do I push one number up, which of several designs is best, how do I cover many slices at once, and what breaks in this change?

All four follow the same rule from [[verification|Verification]]: a claim only counts once a run proves it.

```mermaid
flowchart TD
  Q{What do you need?} -->|move one metric| H[Hillclimb]
  Q -->|best of several attempts| A[Arena]
  Q -->|cover many slices| S[Swarm]
  Q -->|find what a diff breaks| I[Interrogate]
```

## Hillclimb: one change, one measurement

Hillclimb improves one measurable thing, such as throughput or load time, against a target. You fix the metric, the direction that counts as better, and a stop rule pairing a target with a minimum number of attempts so one lucky win cannot end the run.

Build a measurement harness, prove it separates slow from fast cases, and freeze it. Each loop tests one hypothesis: edit, measure before and after, run regression tests. Keep a commit only if the metric moves past noise and tests stay green; otherwise revert in full and log the attempt.

## Arena: same task, many candidates

Arena runs six phases: **Frame, Fan out, Cross-judge, Pick, Graft, Verify**.

1. **Frame:** write one shared prompt, a 3–6 criterion rubric (hidden from candidates), and give each candidate its own git worktree so workers never fight over shared files.
2. **Fan out:** launch N candidates in parallel across different models, each returning the artifact and a short rationale of rejected alternatives.
3. **Cross-judge:** a read-only judge from a different model vendor scores every candidate by path label against the rubric.
4. **Pick & Graft:** read every candidate end to end, pick the most extensible base, and hand-port the best 1–2 ideas from losing candidates so one mental model stays intact. If all candidates converge, ship the consensus; if they diverge wildly, the prompt was vague — reframe and rerun.
5. **Verify:** prove the synthesized artifact against the real code before shipping.

## Swarm: many slices, one report

Swarm runs four phases: **Frame, Fan out, Aggregate, Report**. Partition work into slices (or race N workers under a declared rule: `first pass`, `rank all` or `best-of`). Each brief stands alone and names exact commit SHAs and measurement methods when verifying or benchmarking.

Workers return `PASS`, `ISSUES` or `BLOCKED` with evidence. During aggregation, drop any result missing the required SHAs or method and respawn once; a missing slice is a gap, never a pass. Return one compact summary table so raw worker logs never flood the main context.

## Interrogate: break the diff

Interrogate spawns adversarial reviewers from different model families in separate worktrees (with uncommitted changes copied in) under one rule: **prove every finding with a real command against the real code**. Style nits, naming opinions and unrun "this might break" guesses are dropped. Rerun every reported repro command to verify it breaks the stated intent, merge findings sharing a root cause, and keep every verified bug across all adversaries.

## Which one, and when not to

| Pattern | Agents do | You get back |
|---|---|---|
| Hillclimb | one hypothesis per loop | a log and one commit per win |
| Arena | the same task in parallel | one grafted, verified artifact |
| Swarm | different slices or a race | one consolidated result table |
| Interrogate | try to break one change | only rerun-verified bugs |

> [!important]
> These patterns spawn many runs at once and burn tokens fast. For a small config edit or a one-file fix, just make the change.

Related: [[agent-engineering-principles|Agent Engineering Principles]], [[blast-radius-analysis|Blast Radius Analysis]], [[mixed-model-agent-teams|Mixed-Model Agent Teams]], [[dynamic-workflows|Dynamic Agent Workflows]].

## Sources

- [A plain-language guide to the skill pack's terms](https://x.com/chasen_liao/status/2130896870671315407)
- [hillclimb playbook (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/hillclimb.md)
- [arena skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/arena/SKILL.md)
- [swarm skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/swarm/SKILL.md)
- [interrogate skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md)
