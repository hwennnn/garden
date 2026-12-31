---
title: Headless Browser Fleets
description: Scaling headless Chromium and Playwright workers for agents and deterministic cloud rendering without memory leaks or slow cold starts.
tags: [system-design, ai-infra]
date: 2026-12-24
---

A **headless browser fleet** is a pool of remote Chromium browsers running without a visible screen, controlled in code through **Playwright** or the **Chrome DevTools Protocol (CDP)** (Chromium's low-level automation protocol). Running one browser on a laptop is easy. Running hundreds at once for cloud agents or rendering jobs breaks on memory leaks, leftover zombie processes, slow startup, and inconsistent output.

**Concrete example.** If 50 agents each open Chromium tabs inside one shared server and never recycle the browser process, leaked tabs quickly eat all RAM and trigger OS out-of-memory kills that crash unrelated agents. A fleet isolates each browser in its own non-root container or microVM, keeps warm instances ready, and recycles each browser after a fixed number of jobs. For crawling-specific dynamic page detection and CDP asset blocking, see [[web-crawling-and-search/js-rendering-with-playwright-and-cdp|JS Rendering with Playwright and CDP]].

```mermaid
flowchart LR
  Agent[Agent or render job] --> Router[Fleet router / queue]
  Router --> Pool[Warm browser pool]
  Pool --> B1[MicroVM / non-root container + Chromium]
  Pool --> B2[MicroVM / non-root container + Chromium]
  B1 --> Enc[Frame capture / FFmpeg encoder]
  B1 --> Art[(Object store artifacts)]
```

For how the agent itself perceives and acts inside each tab (DOM pruning, accessibility trees, visual grounding, and action verification), see [[ai-infra/browser-agents|Browser Agents]].

## Why self-hosted Playwright hits a wall

A headless browser still parses HTML, runs JavaScript, decodes images, and lays out pages. Each Chromium instance consumes hundreds of megabytes of RAM and multiple CPU threads. When workers launch browsers on the same host as the agent loop, memory pressure slows every concurrent job and triggers out-of-memory kills ([Running Playwright at scale](https://www.getsolari.com/blog/how-to-run-playwright-at-scale-in-the-cloud-solari)).

Separating the browser fleet from agent workers lets you scale browser nodes independently, pin browser versions in one image, and reclaim crashed browsers without killing the [[durable-runs|durable agent run]].

## Isolation and container flags

Never run Chromium as `root` when visiting untrusted pages. Running as `root` disables Chromium's internal sandbox. Playwright's own Docker documentation warns that its default root image is only for trusted tests; for untrusted sites, run as a dedicated non-root user with a seccomp profile, or place each browser inside a [[sandbox-runtime-comparison|microVM]] ([Playwright Docker docs](https://playwright.dev/docs/docker)).

Three operational fixes prevent most fleet crashes:

- **Shared memory (`/dev/shm`):** Docker defaults to 64 MiB for `/dev/shm`, which crashes complex pages. Mount a larger `/dev/shm` (at least 1–2 GiB) or use `--ipc=host` only on trusted single-tenant nodes.
- **Process recycling:** long-lived Chromium processes leak memory across dozens of pages. Recycle each browser process after a fixed job count or RSS threshold enforced by cgroups v2 `memory.max`.
- **Reap zombies:** run an init process (`tini` or `dumb-init`) as PID 1 in every browser container so crashed renderer child processes do not accumulate.

## Warm pools vs isolation levels

| Strategy | Cold start | Isolation | Memory cost | Use when |
|---|---|---|---|---|
| Reused `BrowserContext` in warm Chromium | ~10–50 ms | Same browser process; cookies/storage isolated | Lowest | Trusted internal pages or single-tenant batch renders |
| Fresh Chromium process per job | ~500 ms–1.5 s | Process boundary | Medium | Multi-page agent browsing with leak protection |
| Warm microVM snapshot pool | ~150–250 ms restore | Dedicated guest kernel + network namespace | Higher, reduced by CoW RAM | Untrusted web pages or code-to-video rendering |

Pre-warming a pool of idle browsers (or restoring from a golden VM snapshot with Chromium already loaded) hides boot latency while keeping per-job state clean ([microVM snapshot restore](https://x.com/heman10x/status/2127188624735457667)).

## Deterministic cloud rendering

When a browser fleet renders HTML/CSS/JS into screenshots or video frames (for example, feeding frames into FFmpeg), non-determinism causes flaky diffs and jittery video:

- **Pin environment:** bake exact Chromium binaries, system fonts, and locale settings into the image.
- **Control time and randomness:** drive animations from a virtual clock or explicit frame timestamp instead of wall-clock `requestAnimationFrame`, and seed any PRNG.
- **Disable network drift:** block external font and CDN fetches during render; bundle assets locally or serve them through a deterministic local proxy.
- **Separate capture from encode:** write frames or stream raw video over a pipe to a dedicated encoder worker with bounded concurrency so heavy CPU encoding does not starve browser layout.

> [!important]
> Treat every browser process as disposable. Enforce a hard cgroup memory limit, recycle processes after a fixed number of jobs, and keep the agent's durable state outside the browser host.

Related: [[microvm-sandbox-internals|How MicroVM Sandboxes Work]], [[sandbox-runtime-comparison|Sandbox Runtime Comparison]], [[agent-budgets|Agent Budgets]].

## Sources

- [Playwright Docker documentation](https://playwright.dev/docs/docker)
- [How to Run Playwright at Scale in the Cloud](https://www.getsolari.com/blog/how-to-run-playwright-at-scale-in-the-cloud-solari)
- [Sandboxes from 0 to 1 (snapshot restore benchmarks)](https://x.com/heman10x/status/2127188624735457667)
