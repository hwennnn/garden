---
title: Code Review
tags: [engineering-practice]
date: 2026-11-06
description: "A reviewable change is one a person can understand and own, with the mechanical reading automated and revert kept cheap."
---

Code review is how a change becomes something a person will stand behind. When agents write the diff, the volume goes up and reading every line stops scaling. The answer is not to stop reviewing. Automate the mechanical reading, spend human attention on intent and risk, and make a bad merge cheap to undo.

```mermaid
flowchart LR
  Diff[diff] --> Mechanical[mechanical reading]
  Mechanical --> Human[human judgment]
  Human --> Revert[fast revert]
```

## One purpose

Small is not the same as focused. Five unrelated edits can be a few dozen lines and still be a poor change, because the reader can't tell which assumption to challenge. A single feature can have a clear purpose and still be too big to understand. The unit to review is a change someone else can understand, check and own.

Some practical ways to cut a change:

- Land a walking skeleton that runs, then fill it in.
- Keep an infrastructure change separate from the feature that uses it.
- Put a disputed design in its own change, apart from routine code.
- Merge in small steps instead of one giant PR at the end.

Generating code got cheaper. Understanding it did not. A diff that mixes a refactor, a new design, a speedup and a feature can pass its tests and still hide which assumption matters most.

## What the reader is shown

A diff view can be fast, handle huge PRs and have a "reviewed" checkbox on every file, and people still skip reading it. A useful view answers three questions: where am I, what was the system before, and what changed?

- Start each chunk where its function starts, so the reader isn't staring at three lines with no context.
- Tag both ends of code that was cut from one place and pasted into another.
- Push files that don't need reading to the bottom.
- Don't crowd every section with diagrams.

The human pass checks whether the change does what was asked, whether a risky assumption is stated, and whether the author will own the result. Style nits and type errors belong in automated checks ([[Verification]]), where the author sees them before asking for review.

## Rules and layers

A common baseline is that every change needs at least one approving review before it lands. It's polite to leave at least one comment, even if it's only "LGTM" (looks good to me). Architecture changes get a separate design review: the engineer brings several options with pros and cons for the team to weigh, not one finished plan.

When agents write most of the code, teams move most of the reading in front of the person: tests and a fresh-context agent review before the PR, voted bot findings, blocking checks, then human approval scaled by risk. [[ai-code-review-pipeline|AI Code Review Pipeline]] walks through one such setup, and how to stop an agent author and an agent reviewer from looping forever.

## Review the objective, not every line

Model reviewers miss bugs. One study found the best AI code reviewer caught the bug on its first try only 42% of the time. Skimming the diff doesn't prove the code is correct either.

Another approach is to state the objective in plain language and let a verification tool prove the code meets it for every possible input. A person then reviews the objective and the plan instead of each line. For a login, a test checks that the right password works. A proof can show that no wrong password ever does.

This still needs a focused change. A verifier pointed at a vague objective proves the wrong thing.

> [!important]
> Keep revert cheap. If undoing a merge is slow or scary, reviewers either block everything or wave it all through. Feature flags, staged rollouts and a one-step revert undo most mistakes in minutes.

## Noisy agent timelines

Agent-written changes make pull request timelines noisier. Agents push commits and leave review comments of their own, so the few facts a merger needs get buried under activity. Scrolling past dozens of comments just to learn why a change cannot merge is common.

A useful overview puts merge readiness and the next step at the top, summarizes recent review activity, and lets the reader filter the conversation down to unresolved threads. That is the same idea as the rest of this page: automate the mechanical reading so a person can see intent and blockers first.

[[Agent Harness]] is the loop that produced the diff. [[LLM Observability]] covers keeping a model-based reviewer affordable, for example with a shared prompt prefix and a model chosen because it measured well on this job.

## Sources

- [Noisy agent PR timelines and merge readiness](https://x.com/depoll/status/2118466454496698504)
- [Small is not focused](https://x.com/GenAI_is_real/status/2110223030912004267)
- [A review surface people actually read](https://x.com/wuweiweiwu/status/2111172839889887587)
- [Review the objective](https://x.com/alexlavaee/status/2112938102591553636)
- [How the Claude Code team does code review](https://x.com/addyosmani/status/2114604912520921136)
- [Reviewer cost and prefix cache](https://blog.cloudflare.com/obsessive-inference-optimization/)
- [Engineering culture deep dive, part 1](https://newsletter.pragmaticengineer.com/p/facebook)
- [Software engineering at a proprietary trading company](https://newsletter.pragmaticengineer.com/p/optiver)
