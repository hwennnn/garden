---
title: Profile-First Performance Work
description: Why "make it faster" makes an agent add a cache, and how naming the structure you want (flat arrays, struct of arrays, parallel awaits) gets a real speedup.
tags: [engineering-practice]
date: 2026-11-03
---

**Profile-first performance work** means measuring where time goes before changing anything, then matching each slow spot to a known fix. Ask a coding agent to "make it faster" and it will probably add a cache. People who do performance work name the exact structure they want instead ([source](https://x.com/Voxyz_ai/status/2117342228767281487)).

```mermaid
flowchart LR
  Profile[profile] --> Top[5 slowest spots]
  Top --> Match[match each to one case]
  Match --> Report[report: time, case, lines, expected speedup]
  Report --> Change[change code]
```

## The cases

Run a profile, list the 5 slowest spots with the time each takes, then check each spot against these cases and apply only the one that matches:

| What you see | What to ask for |
|---|---|
| The spot uses a cache | redesign it to be fast on its own; flag caches that hide a slow design |
| A hot loop keeps hitting hash tables | a flat array, pointers turned into array indexes, hot data packed into the upper bits of the index |
| Many objects, but each pass reads only one or two fields | a structure of arrays instead of an array of structures (AoS to SoA) |
| Independent awaits run one after another | run them in parallel |
| None of the above | a rewrite using data-oriented design |

The cache case comes from prompts a performance engineer shares: "caching is cope for a slow design". His version goes further: don't add caches, delete the ones you have, and redesign instead ([source](https://x.com/jarredsumner/status/2117037940031496252)).

## Report first

Ask for a report before any edit. For each spot it lists the current time, the matched case, the file and lines to change, and the expected speedup. A person then picks which changes to make. [[fast-ci|Fast CI Pipelines]] uses the same report-first audit for CI time.

## Sequential awaits in hot paths

The fourth case is easy to hunt for across a whole codebase. One prompt: scan all hot paths and fix any unnecessary sequential async calls. The diffs are small and easy to review, and the scan almost always finds something ([source](https://x.com/_dylanga/status/2117099613022732412)).

> [!important]
> Name the data layout you want. "Faster" alone gets you a cache.

For the tools that find the slow spots (perf, flame graphs), see [[storage-engineering/performance-tooling|Performance Tooling]]. For working with agents in general, see [[working-with-coding-agents|Working with Coding Agents]].

## Sources

- [A profile-first performance review prompt](https://x.com/Voxyz_ai/status/2117342228767281487)
- [Things to say when doing perf work](https://x.com/jarredsumner/status/2117037940031496252)
- [Fix unnecessary sequential async calls](https://x.com/_dylanga/status/2117099613022732412)
