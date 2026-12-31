---
title: CI on Spot Instances
description: Running CI jobs on self-hosted cloud spot machines instead of hosted per-minute runners, with a saved image for fast startup and on-demand fallback for long jobs.
tags: [engineering-practice]
date: 2026-12-01
---

**Spot instances** are spare cloud machines sold at a steep discount, with the catch that the provider can take them back at short notice. CI jobs are short and can be retried, which makes them a good fit.

One team cut its CI bill about 11x, from \$10.6k to \$1k a month, by moving from GitHub's hosted runners to self-hosted runners on EC2 spot.

## Where the savings come from

- **Price per minute.** Hosted runners cost \$0.022 a minute in their setup; spot cost about \$0.002. On-demand machines, used as a fallback, cost about \$0.006.
- **Right-sized machines.** Light jobs moved to 2-vCPU machines instead of 8.
- **A saved machine image.** With dependencies baked into the image and nothing installed on boot, a runner starts in about 35 seconds instead of 3 minutes, with no warm pool.

They used the open-source `github-aws-runners` project to launch runners on demand.

```mermaid
flowchart LR
  Job[CI job queued] --> Spot{spot capacity, short job?}
  Spot -->|yes| S[spot runner from saved image]
  Spot -->|no| D[on-demand runner]
  S -->|reclaimed| R[retry job]
```

## Spreading jobs across providers

Spot is not the only way down. Another team left a single third-party runner service after a \$1k monthly CI bill and spread jobs across three runner providers in round robin. Together with many smaller optimisations, their average vCPU minute became about 6x cheaper.

| Run type | Before | After | Change |
|---|---|---|---|
| PR run (code change) | \$0.4909 | \$0.0636 | -87% |
| Push to main | \$0.1168 | \$0.0052 | -96% |
| Fast lint | \$0.0032 | \$0.0003 | -90% |
| Release | \$0.7844 | \$0.1219 | -84% |

Broken down by run type, every workflow got cheaper, from 2.8x for a validation-only release to 22x for a push to main.

## Gotchas

### Long jobs die near the end
**Symptom:** a 40-minute build fails at minute 38.

**Cause:** the spot machine was reclaimed mid-job.

**Fix:** keep long jobs on on-demand machines, and retry automatically on interruption ([[fast-ci|Fast CI Pipelines]]). Fast tests also shrink how much work a reclaim throws away.

### Cold starts without an image
**Symptom:** jobs wait around 2 minutes from queue to start.

**Cause:** another team ran the same tool without a warm pool or baked image, so every runner booted and installed from scratch.

**Fix:** bake the image so nothing installs on boot, or keep a warm pool.

### Spot capacity runs out
**Symptom:** no spot machines at busy times.

**Fix:** fall back to on-demand automatically instead of failing the job.

> [!important]
> Spot is cheap only while jobs are short and safe to retry. Bake the image, right-size machines, and fall back to on-demand for anything long.

Related: [[fast-ci|Fast CI Pipelines]], [[ci-job-splitting|Splitting CI Jobs]].

## Sources

- [Cut our CI bill ~11x with EC2 spot](https://x.com/silennai/status/2127528846400672232)
- [Steps: estimate, quota, image, benchmark, cut over](https://x.com/silennai/status/2127529056182608161)
- [On-demand fallback for long jobs](https://x.com/silennai/status/2127531116596744358)
- [~30s start with no warm pool](https://x.com/silennai/status/2127627167169135017)
- [Retry on interruption](https://x.com/oderajoseph/status/2127540020357861698)
- [Cold starts without a warm pool](https://x.com/YanShu96/status/2127615021203312795)
- [Spot capacity limits](https://x.com/ShubhamMal72313/status/2127552799475208230)
- [Fast tests dampen preemption](https://x.com/charlesma_/status/2127588579040018776)
- [About 6x cheaper vCPU minutes across 3 providers](https://x.com/agiprep/status/2129293244882391322)
- [\$1k monthly CI bill on a hosted runner service](https://x.com/agiprep/status/2128135817097019537)
