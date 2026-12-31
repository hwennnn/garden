---
title: Fast CI Pipelines
description: Where CI time actually goes (waiting for a machine, setup, then tests), and the changes that took one pipeline from 40 minutes to 2.
tags: [engineering-practice]
date: 2026-10-31
---

A fast CI pipeline is one where a pull request gets its checks back in a couple of minutes, not half an hour. This matters more once coding agents write most changes: an agent pushes, waits for CI, fixes the red check and pushes again. If writing code gets 10x faster and CI doesn't, CI is what everyone waits on.

One team took its PR wait from up to 40 minutes down to 2. Most of the win was not in the tests at all. Another team confirmed the same playbook took them from 18 minutes to 43 seconds ([source](https://x.com/yiliush/status/2117388352626557377)). A third team got its whole pipeline under a minute, 47 seconds at best. It moved tests, typecheck, lint and format onto Bun's built-in commands, filled shards by recorded test time, ran only the tests a PR's diff can reach, and built the backend app once per process ([source](https://x.com/pontusab/status/2123750671795261748)).

## Where does a job's time go?

Split every job into three parts: waiting for a machine, setup, and running. An audit of the last 150 runs, split this way, is the cheapest way to find the real bottleneck.

```mermaid
flowchart LR
  Wait[wait for runner] --> Setup[checkout, cache, install]
  Setup --> Run[lint, typecheck, build, tests]
  Run --> Result[PR status]
```

You can hand this audit to a coding agent. Have it pull the runs with `gh`, list the 5 slowest jobs with seconds per part, then check nine things in turn:

- jobs queueing on the default runners
- slow lint
- slow typechecking
- unsharded tests, or machines that are too small
- every test file reloading the whole app
- slow setup: cache misses, clones that aren't blobless, more parallel tasks than cores
- jobs that could run in parallel but don't
- every PR running the full test suite
- no local checks before the push

Ask for a report first, with the cost of each problem in seconds, the line to change and the expected saving. Keep fixes that cost money or run fewer tests apart, so a person decides on those.

When the first team ran this audit, half of its test jobs were missing the dependency cache. GitHub scopes PR caches to their own branch, and nothing seeded a cache from main, so most PRs started cold. The bug had been there all year. Agents watching CI just retried instead of fixing it.

## Waiting and setup

- **Get off the default hosted runners.** Jobs waited up to 11 minutes for a machine. Third-party runners started them in 8 seconds, with one `runs-on` line per job.
- **Move every job, even tiny ones.** A 5-second job that waits 10 minutes for a machine is a 10-minute job.
- **Cache `node_modules`.** A 13-second restore replaced a 33-second install.
- **Use a blobless clone** (`filter: blob:none`), not a shallow one. Shallow clones break anything that reads git history. Checkout went from 36 to 12 seconds.

Runners alone took the pipeline from 40 minutes to about 10. Setup fixes cut one test job from 168 to 74 seconds while the tests inside barely changed.

## Faster tools and smarter test runs

- **Swap slow tools.** Lint went from 2 minutes on ESLint to 5 seconds on Oxlint. A cold typecheck took 70 seconds on `tsc`, 13 on TypeScript 7 and under 5 with `bun check`.
- **Buy cores, not shards.** One 8-minute test target became six shards on 8-vCPU machines, each with its own database. Each shard spent most of its CPU loading modules, so bigger machines mattered more than more shards.
- **Stop reloading the app per test file.** Vitest gives every file a fresh worker by default. Setting `isolate: false` cut each shard from 100 to 35 seconds. Tests then leak state into each other, so add a hook that resets state after every file.
- **Match parallelism to cores.** A 4-vCPU job was running 8 tasks at once. Halving that was just as fast and removed a flaky test.

## Run less, and run it in parallel

Lint, typecheck, build and tests all run at once, so a PR takes as long as its slowest job. Look at what else that slowest job does: moving migration checks and other apps' tests out of the first shard cut 2 minutes.

A PR only tests the projects it touched (`nx affected`), and the full suite runs nightly on main. Then test the skip logic itself. A server change hidden from Nx on purpose made all six shards skip and report green. That case now fails the run. [[ci-test-selection|CI Test Selection]] covers this pattern in more detail.

Deleting tests didn't help. An audit of 20,000 test cases found almost nothing worth cutting, because the time was never in the tests.

## Catch errors before the push

A pre-push hook runs format, lint and typecheck on changed files in under 9 seconds. An agent that hits a type error locally fixes it in seconds instead of waiting for CI. Put the check in a hook rather than a line in an agent instructions file, because agents skip steps.

## What it costs

The CI bill went from \$230 to \$4,300 a month. The team still counted it as the cheapest way to make agents faster.

> [!important]
> Measure waiting, setup and running separately before you optimize. The tests are often the smallest part.

Splitting big jobs into many small ones is another lever, but it only pays when nothing limits how many jobs run at once. See [[ci-job-splitting|Splitting CI Jobs]].

Related: [[ci-spot-runners|CI on Spot Instances]], [[ci-test-selection|CI Test Selection]], [[verification|Verification]], [[software-factory|Software Factory]].

When parallel coding agents are the main consumers of CI, see [[agent-native-ci|Agent-Native CI]] for push-to-green p95 budgets, Perfetto workflow traces, and automated CI regression audits.

## Sources

- [How I made our CI 20x faster](https://x.com/owengretzinger/status/2116291924219060319)
- [A prompt to audit where CI time goes](https://x.com/Voxyz_ai/status/2116636332344889391)
- [CI speedup summary](https://x.com/owengretzinger/status/2117003552472355024)
- [The same playbook: 18 minutes to 43 seconds](https://x.com/yiliush/status/2117388352626557377)
- [Our full CI pipeline is now sub 1 min](https://x.com/pontusab/status/2123750671795261748)
