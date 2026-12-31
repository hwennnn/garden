---
title: Agent-Native CI
description: Why parallel coding agents turn CI wait time into the main bottleneck, with concrete latency budgets, Perfetto workflow traces, single-command local checks, and automated CI regression audits.
tags: [engineering-practice]
date: 2026-12-31
---

**Agent-native CI** treats continuous integration latency as a direct multiplier on coding-agent throughput. When one engineer pushes three times a day, a 10-minute build is annoying; when ten coding agents push, read failures, fix them, and re-run dozens of times before a human ever opens the PR, a 10-minute build means agents spend more time waiting than writing code.

Every second shaved off CI compounds across every commit, every PR, and every parallel agent.

## Measure what the agent actually waits for

Most teams look at average duration of a single test job. Agents do not care about averages—they wait for the last required check to turn green.

- **Track push-to-green wall time.** Measure from `git push` to the last required check passing.
- **Split every job into three buckets.** Separate **queue time** (waiting for a runner), **setup time** (checkout, toolchain, dependency restore), and **execution time** (running the actual check). Each bucket has a different fix.
- **Watch p50 and p95, not averages.** Averages hide the slow tail builds that stall an entire agent batch.
- **Trace workflows in Perfetto.** Convert a GitHub Actions workflow run into a **Perfetto** trace (a timeline flamegraph viewer) so you can see idle gaps, serial dependencies, and slow setup steps across parallel jobs at a glance.

```mermaid
flowchart LR
  Push[git push] --> Queue[Runner queue]
  Queue --> Setup[Checkout and deps]
  Setup --> Exec[Lint, typecheck, sharded tests]
  Exec --> Green[Last required check passes]
```

## Aggressive latency budgets

Setting explicit budgets keeps CI from silently regressing as the repository grows:

| Stage | Target budget | Why it matters |
|---|---|---|
| Pre-commit (staged files) | < 3 seconds | Catches formatting and lint errors before a commit even exists |
| Pre-push (types + affected tests) | < 10 seconds | Stops broken pushes before they burn runner minutes |
| Runner queue time | < 5 seconds | Warm pools or self-hosted runners avoid hosted-queue spikes |
| Environment setup | < 15 seconds | Pre-baked images and warm caches beat installing from scratch |
| Lint and format | < 1 second each | Fast native tools (`oxc`, `ruff`, `biome`) never become the bottleneck |
| Typecheck | < 5 seconds | Incremental builds and project references keep checks tight |
| Test execution | < 30 seconds per shard | Horizontal sharding turns a 4-minute suite into eight 30-second shards |
| Full PR feedback | < 1 min p50, < 2 min p95 | Agents can iterate dozens of times before human review |

For the mechanics behind caching, splitting, and test selection, see [[fast-ci|Fast CI]], [[ci-job-splitting|CI Job Splitting]], and [[ci-test-selection|CI Test Selection]].

## Local feedback loops agents actually run

Agents routinely skip multi-step check instructions buried in a long markdown file. Fix that mechanically:

- **One local command that mirrors CI.** Expose a single command (for example `./bin/check` or `npm run check`) that runs the exact required checks locally.
- **Fast hooks on staged files.** Use a parallel hook runner such as `lefthook` or `hk` to format and lint only staged files in under 3 seconds.
- **Run affected tests before push.** Catch type errors and broken imports locally in under 10 seconds instead of waiting on remote runners.

## Automated CI performance audits

Once your baseline is fast, keep it fast by treating CI speed like a production SLO:

1. Give a coding agent access to the last 150 CI runs.
2. Have it rank where wall-clock time and runner spend actually go.
3. Optimize the single biggest bottleneck first, requiring before-and-after numbers from real runs.
4. Enforce step-level time budgets in CI so regressions fail fast or trigger a daily audit PR.

## When tight budgets break

- **Flaky tests wreck p95.** One 5% flake across 10 parallel shards gives a ~40% chance any PR run fails and retries, blowing past a 2-minute p95 budget. Quarantine or fix flakes before adding more shards.
- **Over-aggressive caching hides clean-build bugs.** Always run a periodic no-cache build on `main` so broken lockfiles or missing transitive dependencies do not slip through.

> [!important]
> Optimize for push-to-last-required-check wall time at p95, give agents one local command that reproduces CI, and enforce step budgets with before-and-after measurements from real runs.

## Sources

- [59 CI/CD optimizations for an agent-native codebase (@0xRajat)](https://x.com/0xRajat/status/2135684988943376757)
