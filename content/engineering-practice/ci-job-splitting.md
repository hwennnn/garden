---
title: Splitting CI Jobs
description: Cutting CI time by splitting big jobs into many small parallel ones, and the runner limits that make splitting backfire.
tags: [engineering-practice]
date: 2026-11-04
---

**Splitting CI jobs** means breaking one long job into many short ones that run at the same time. A PR waits for its slowest job, so ten 60-second jobs beat one 10-minute job, as long as all ten can start right away.

One team set a goal of about 60 seconds per PR job and got there mostly this way. TypeScript went from 7 jobs per PR to 12, and Go from 17 to 27. The slowest TypeScript job dropped from 226 s to under 60 s ([source](https://x.com/guzmanpintos/status/2117286339183853809)).

```mermaid
flowchart LR
  Big[one 226 s test job] --> S1[shard 1]
  Big --> S2[shard 2]
  Big --> S3[shard 3]
  Big --> S4[shard 4]
  S1 --> M[merge coverage]
  S2 --> M
  S3 --> M
  S4 --> M
  M --> Done[slowest job now 48 s]
```

## What they split

- **Shard tests and merge coverage.** Unit tests run in 4 Vitest shards. The coverage gate used to rerun main's tests on every PR. Now a merge job combines the shards' coverage and compares it with a stored summary from main. 226 s became 48 s.
- **One database per test package.** `go test` runs packages in parallel, each with its own clone of the test database. Health checks poll every 2 s. The slowest job went from 216 s to 111 s.
- **Find tests that run twice.** Two jobs ran the same tests. Now they run once, with `-race` on, split by test name across 8 jobs.

## When does splitting backfire?

Splitting only pays when every job can start at once. Any limit on how many jobs run turns the extra jobs into waiting time:

| Limit | What splitting does |
|---|---|
| A fixed fleet of 10 machines | 27 jobs run in three waves, so CI gets slower |
| A cap of N jobs at once | the time moves from running to queued |
| A daily job quota | 1 job split into 8 uses it 8 times faster |
| Per-minute billing | eight 50-second jobs bill as 8 minutes |

## A worked example: one editor's CI

CI for a small code editor written in Go went from about 9.5 minutes to 2 minutes 32 seconds, with every OS still tested on each PR ([pull request](https://github.com/sorrycc/Mayoi/pull/102), [source](https://x.com/chenchengpro/status/2117052354961015221)).

- Each OS's tests spread over five runners.
- Each shard keeps its test times, so the slowest tests start first.
- A UI test helper drew a frame every 16 ms for half a second (31 frames per call). Now it draws only the frames it needs.
- Windows jobs turn off Defender's real-time scanning.

Windows is still the slowest job, at about 140 s. Of that, 55 s is checkout, Go setup and cache restore.

> [!warning] Gotcha: caches that hide or lose work
> **Symptom**: every job builds from scratch, or a broken test stays green.
>
> **Cause**: the Go setup action only saved its cache from green jobs, so once main went red, nothing was cached. Separately, Go's test cache kept returning an old pass for a test that was failing on main.
>
> **Fix**: save build caches whether tests pass or not, and don't trust a cached test result for a check you rely on.

> [!important]
> Split jobs only when your runners can start them all at once. Otherwise you trade running time for queue time.

Related: [[fast-ci|Fast CI Pipelines]], [[ci-test-selection|CI Test Selection]].

## Sources

- [We split our CI into 2x more jobs. That's why it got 4x faster.](https://x.com/guzmanpintos/status/2117286339183853809)
- [Make CI about 4x faster (pull request)](https://github.com/sorrycc/Mayoi/pull/102)
- [CI 4x faster](https://x.com/chenchengpro/status/2117052354961015221)
