---
title: AI Code Review Pipeline
description: Layers of automated review that read a change before a person does, the rules that stop agent loops from cycling forever, and how teams cut reviewer inference cost.
tags: [engineering-practice]
date: 2026-12-24
---

An **AI code review pipeline** is a sequence of automated checks and reviewer agents that inspect a **pull request (PR)**—a proposed code change—before a human reads it, so human attention goes straight to the risky parts. For example, deterministic linters and tests catch syntax and type errors first, then a reviewer agent checks for missing edge cases before pinging a maintainer. It answers a simple problem: agents write more code than people can read line by line, while review still needs to improve overall code health ([Google Engineering Practices](https://google.github.io/eng-practices/review/reviewer/standard.html)).

One team whose agent writes about 90% of its code more than doubled its merged PRs between June and September. Over the same months, the share of PRs that had to be reverted fell by more than 40%. It didn't drop review. It moved most of the reading in front of the person.

```mermaid
flowchart LR
  Pre[agent runs tests, fresh reviewer] --> Bots[parallel bug hunters + vote]
  Bots --> Sec[security review]
  Sec --> CI[blocking checks]
  CI --> Human[human, scaled by risk]
  Human --> Roll[merge queue, flags, staged rollout, revert]
```

## The layers

- **Before the PR.** The agent runs the tests and the build and shows the output instead of saying "done". A second agent with a fresh context reads the diff.
- **A review file.** Code owners write a short `REVIEW.md`: what failure means in their area ("the docs should not lie"), a cap on nits, paths to skip, a file and line for every finding, and a summary that says "no issues" plainly.
- **Voted findings.** Several agents hunt for bugs in parallel. A separate vote keeps only the findings enough of them agree are real. Style-only findings are dropped, and old bugs are marked pre-existing so the author isn't blamed.
- **Every finding answered.** Fix it, or close it with a short reason. A PR can't merge while a code review or security finding is open.
- **Risk sets the bar.** The change, not the author, decides how many human approvals it needs. Agent approvals don't count as human ones, and a new untrusted commit means the PR must be approved again. For risky cross-cutting diffs, pair review with [[blast-radius-analysis|Blast Radius Analysis]].
- **After merge.** A merge queue runs the checks on main with the change applied. New features go out behind flags, to internal users first, then in stages.

Since the AI reviewer launched, the share of PRs getting real review comments went from 16% to 54%.

## Scoring the reviewer

The reviewer is tested daily against a collection of past PRs that caused incidents, where engineers confirmed where each bug was. Every new incident joins the collection.

Catching more bugs is easy if you also report lots of non-bugs, so noise is measured too. Each comment is sorted by how the person handled it: fixed, rejected, intentional, or didn't matter. The reviewer also runs on PRs known to be clean, to see how often it flags something that would have led to a harmful change.

## Cost and latency control

AI reviewers get expensive fast as PR volume grows. Two engineering reports show how large the headroom is:

- **Cloudflare** saw average review cost double from $1.19 to $2.43–$2.46 per run. By fixing prompt caching and adding model routing across its specialist reviewers, it cut average cost by 68% down to $0.77 while cutting median review time from 4m 09s to 1m 32s ([Cloudflare Blog](https://blog.cloudflare.com/obsessive-inference-optimization/)).
- Another team reported cutting its PR review agent's cost 12x and latency 6x while catching 4x as many real issues through targeted prompt and scoping changes ([source](https://x.com/MichaelThiessen/status/2113346979757523382)).

## Review has to converge

An agent author and an agent reviewer can loop forever. One PR cycled more than fifty times overnight before someone stopped it by hand. When the team ran `git blame` on what the reviewer kept flagging, about 59% was code that had been there since the first pass. Each round found a few more old bugs, not new ones.

A nit costs a person one second to dismiss. It costs an agent another commit and another round of review. The fixes:

1. After three rounds, ask the author to rethink the approach.
2. After the first rounds, review only the new diff.
3. Name the class of bug, so the author fixes every instance and not just one line.
4. Don't report the same issue twice.

> [!important]
> Track human effort, reviewer inference cost and reverts together. Reading less only counts as a win if reverts and incidents don't go up.

Related: [[code-review|Code Review]], [[blast-radius-analysis|Blast Radius Analysis]], [[verification|Verification]].

## Sources

- [How the Claude Code team does code review](https://x.com/addyosmani/status/2114604912520921136)
- [A summary of that review setup](https://x.com/undefinedKi/status/2116634779583979805)
- [Cutting our inference bill by 68% by being obsessive about optimization (Cloudflare Blog)](https://blog.cloudflare.com/obsessive-inference-optimization/)
- [Cloudflare AI code reviewer cost thread](https://x.com/Cloudflare/status/2112280767308918908)
- [PR review agent 12x cheaper, 6x faster, 4x more real issues](https://x.com/MichaelThiessen/status/2113346979757523382)
- [Google Engineering Practices: The Standard of Code Review](https://google.github.io/eng-practices/review/reviewer/standard.html)
