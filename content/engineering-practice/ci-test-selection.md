---
title: CI Test Selection
description: Run only the tests a change can reach on pull requests, keep the full suite where it guards a deploy, and stop paying for workflow runs nobody needed.
tags: [engineering-practice]
date: 2026-10-27
---

Test selection (also called test impact analysis) means running only the tests a change can actually affect, instead of the whole suite on every pull request. It matters once code gets cheap to write: when agents author most changes, CI becomes the queue everything waits in.

One large AI lab saw its CI jobs grow 25x in six months, and its merges went from about 2,500 a day in May to more than 30,000 a day in September. Its advice is to "assume your architecture will be at a 25x load within two quarters". It built a dedicated service that picks each change's tests from past results and package relevance.

## Why not just run everything?

Running every test on every change works up to a point. Past that, CI gates get long, expensive and untrustworthy. There is also an agent-specific reason. A person can tell which failures don't apply to their change, while an agent needs more direction. Given a precise set of relevant tests, an agent can check its own work and iterate.

## How selection fits on GitHub Actions

Most teams already hold half of the signal: the dependency graph in their build tool. Turborepo, Nx, Bazel, Gradle, Vitest and Jest can each work out which packages and tests a change reaches.

```mermaid
flowchart LR
  PR[pull request] --> Graph[dependency graph]
  Graph --> Affected[affected tests only]
  Affected --> Queue[merge queue]
  Queue --> Full[full suite]
  Main[main branch] --> Full
  Full --> Deploy[deploy]
```

A pull request runs the tests of the packages it changed plus every package that depends on them. The default branch and the merge queue keep running the full suite, so a test that selection skipped still runs before a deploy. The graph only says which tests a change *can* reach. A history-based selector adds which tests tend to fail for changes like this one.

Some test runners do the graph walk for you. One team passes the PR's git merge base to `bun test --changed=<base>`, and Bun works out which tests the diff can reach ([source](https://x.com/pontusab/status/2123757496330260920)). The tests that do run are spread across shards using recorded test times, refreshed every hour from runs on main ([source](https://x.com/pontusab/status/2123757647492964442)).

## Cutting runs a change never needed

- **Skip whole workflows.** Use path filters, plus job-level `if` conditions so a required check reports instead of hanging while it waits.
- **Run CI once per change.** Drop the double `push` plus `pull_request` trigger. Don't rerun on events such as a PR title edit unless a check actually reads the title.
- **Bound hung jobs.** A stuck job can hold a runner for 6 hours by default. Set `timeout-minutes` from that job's own run history.

| Where | What runs |
|---|---|
| Pull request | Affected tests only |
| Merge queue | Full suite |
| Main branch | Full suite |

> [!important]
> Selection is only safe because the full suite still runs before deploy. Narrow the PR run, never the final gate.

Related: [[fast-ci|Fast CI Pipelines]], [[verification|Verification]], [[software-factory|Software Factory]].

## Sources

- [A CI playbook for agent-heavy repos](https://x.com/yonasbe/status/2112221235333722255)
- [The same playbook as GitHub Actions patterns](https://starsling.dev/blog/anthropic-ci)
- [A CI pipeline under one minute](https://x.com/pontusab/status/2123750671795261748)
