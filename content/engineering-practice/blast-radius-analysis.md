---
title: Blast Radius Analysis
description: How to find what a code change breaks outside the diff by proving one safety fact with runnable code instead of trusting grep or a narrative.
tags: [engineering-practice]
date: 2026-12-24
---

**Blast radius analysis** checks what a code change could break outside the files it directly edits before it merges. Running `grep` (plain text search across files) only finds direct callers by name—it misses indirect breakage like a background job reading a renamed JSON field, or a cache cleanup deleting active keys.

For example, renaming a status string from `"ok"` to `"done"` passes every unit test in the service, yet silently breaks an analytics worker in another folder that filters on `"ok"`. Blast radius analysis hunts down those hidden consumers and proves safety by running real code.

## The five-step evidence ladder

A convincing writeup proves nothing on its own. For every fact the change's safety depends on, push it as far down this ladder as is cheap, and state where you stopped:

```mermaid
flowchart LR
  S1[1 - Claimed in prose] --> S2[2 - Cited file:line]
  S2 --> S3[3 - Walked failure path]
  S3 --> S4[4 - Ran script on real code]
  S4 --> S5[5 - Reproduced in live app]
```

1. **You said so.** Worthless alone.
2. **You pointed at `file:line`.** Verified in your repo or the pinned library source.
3. **You ruled out the bad case.** Walked the control flow step by step and showed it cannot reach the fault.
4. **You ran it.** A short script imports the real module and fails loudly if your assumption is false.
5. **You reproduced it in the running app.** Driven end to end against real state.

## How to run the check

1. **Read the full diff.** Inspect every added, edited and deleted symbol, plus implicit behavior changes the diff does not spell out.
2. **Find the one safety fact.** Most risky-looking changes are safe because of a single invariant, such as "this cleanup only removes already-expired cache keys". If that fact holds, most downstream risks clear at once.
3. **Look where `grep` stops.** Check pinned dependency code, async and teardown timing, JSON wire formats, database columns, cross-language readers, feature flags and code three hops downstream.
4. **Prove the safety fact with code.** Run a small script against the real implementation instead of mocking it away.
5. **Use multiple models on wide diffs.** For a cross-cutting change, run the same blast-radius brief across different models ([[parallel-agent-patterns|Parallel Agent Patterns]]) and keep only findings backed by a real run.

## Worked example: proving a cache-cleanup change

Suppose a PR changes `pruneCache(store, nowMs)` to delete keys in place during iteration. The safety fact is: active keys with `expiresAt > nowMs` are never dropped.

```ts
import assert from "node:assert/strict";
import { pruneCache } from "./cache.ts";

const store = new Map([
  ["expired", { value: "old", expiresAt: 1000 }],
  ["active",  { value: "live", expiresAt: 5000 }],
]);
pruneCache(store, 2000);
assert.equal(store.has("expired"), false);
assert.equal(store.get("active")?.value, "live");
console.log("PASS: active entry preserved");
```

Running this script moves the safety claim from Step 1 (prose) to Step 4 (executed against the real code).

## What a blast-radius report contains

Keep the output tight: what changed, the single safety fact with its evidence step, confirmed risks (with `file:line`, likelihood and cost), cleared items, and the cheapest repro or test to add before merge.

> [!important]
> Never ship a blast-radius review that stops at prose. Prove the single fact safety depends on by running the real code.

Related: [[code-review|Code Review]], [[ai-code-review-pipeline|AI Code Review Pipeline]], [[verification|Verification]], [[parallel-agent-patterns|Parallel Agent Patterns]].

## Sources

- [blast-radius skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/blast-radius/SKILL.md)
- [interrogate skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md)
- [Google Engineering Practices: What to look for in a code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html)
