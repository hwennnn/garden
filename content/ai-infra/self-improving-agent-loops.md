---
title: Self-Improving Agent Loops
description: A worker, a separate checker with a truth map, and a weekly improver turn repeated human corrections into tested skill changes.
tags: [ai-infra]
date: 2026-12-22
---

A **self-improving agent loop** splits a recurring job across three agents — a **worker**, a **checker**, and an **improver** — backed by one shared [[agent-skills|skill]] library. Instead of fixing the same mistakes by hand every week, you turn repeated corrections into tested rule changes that require human sign-off before they stick.

```mermaid
flowchart TD
  W[Worker agent] --> C[Checker agent]
  TM[Truth map] --> C
  C -->|SEND BACK, max 2x| W
  C -->|PASS| H[Human review & corrections]
  H --> I[Improver, weekly]
  I -->|Propose 1 change| AB[Blind A/B test]
  AB -->|Wins + human OK| Lib[Shared skill library]
  Lib --> W
```

## Three roles and a truth map

Start with one repeatable job and one concrete metric you can check in a minute, such as turnaround time, edit count, or factual error rate. "Be helpful" cannot improve because you cannot tell whether a change helped.

- **Worker:** runs the skill for one job. Do the job by hand with the agent once, correct it until the output is ready to ship, and save that procedure as a skill before automating it.
- **Checker:** a separate agent that never rewrites the output. An agent that wrote an answer will defend it; a fresh checker asks only whether every claim is provable. It returns `PASS` or `SEND BACK` with the wrong line, the primary source value, and the skill step that should have caught it. Stop and ask a human after two send-backs on the same piece.
- **Improver:** runs on a weekly schedule, reads recent human corrections and accepted outputs, and proposes one change at a time with evidence and a check for next week. If nothing is worth changing, it stays quiet.

Give the checker a **truth map**: a short table saying where each class of fact lives, how to read it, and which source wins when two sources disagree (for example, a live pricing page over a blog post, or a calendar invite over an email thread).

## Fix the class of mistake, not the incident

One correction is an anecdote; encoding it right away overfits the skill into a long list of one-off accidents. Wait until the same class of mistake happens twice, then pull out the general rule behind both.

Apply each fix at the strongest level that works, from hardest to softest:

| Level | Kind | Example |
|---|---|---|
| Remove the step or use a template | Hard | Pre-filled structure where the bad field cannot appear |
| Approval gate | Hard | Pause and ask a human before a risky action |
| Checker test | Hard | Automated verification step run on every output |
| One line in a skill | Soft | Short instruction in the shared workflow |
| Memory | Soft | Per-agent preference note |

Hard stops block one mistake without warping the rest of the run. Soft text rules get forgotten or cause agents to over-rotate on a narrow correction (see [[make-mistakes-impossible|Make Repeated Mistakes Impossible]]).

## Blind A/B testing skill edits

An agent that edits its own skill will claim the edit is better. Copy the old skill before changing it, then run both versions on a few past tasks (such as three) with the same inputs and format.

Three details keep the test honest:

- **Hide the test.** Keep words like "test", "score", and "compare" out of anything the agent sees, because models behave differently when they know they are being graded.
- **Use an outside judge.** Models favor answers written by their own family. Grade the pairs blind with a judge from another model family (see [[llm-judges|LLM Judges]]), then swap the A/B order and count any flip as a tie.
- **Delete ties.** Keep the edit only if it clearly wins (for example, two of three). A longer skill that merely ties costs context on every future run.

## Raising trust and pruning

Promote an action from ask-every-time to automatic only after it succeeds several times in a row (for example, five clean runs). Keep the shared library small — roughly 100 skills at most — because every skill description competes for attention. When a stronger model arrives, switch off an old skill and rerun the job; if the output holds up, delete the skill.

For fully automated log-driven tuning without a human-in-the-loop review step, see [[self-tuning-agents|Self-Tuning Agents]].

> [!important]
> Tie the worker to one measurable number from day one. If that number does not move after a month of tuning, redesign the job instead of adding more rules.

## Sources

- [Improver template for self-improving agent teams](https://x.com/0xRafy/status/2134811931118620873)
- [Eight-step guide to self-improving agent teams](https://x.com/i/status/2133971218634035204)
