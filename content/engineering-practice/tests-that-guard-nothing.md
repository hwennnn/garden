---
title: Tests That Guard Nothing
description: Three kinds of tests that never catch a real regression, how to spot them, and what to keep instead.
tags: [engineering-practice]
date: 2026-11-18
---

A useful test changes only when the intended behavior changes, and fails only when that behavior breaks. Anything else is noise: it costs review time and CI minutes and still lets bugs through. Coding agents make this worse, because they add tests freely. Ask one to remove a feature and it may add tests asserting the feature is gone.

A test that guards nothing depends on one of three things instead of behavior.

```mermaid
flowchart TD
  T[a test depends on...] --> B[intended behavior] --> K[keep]
  T --> Pa[the past] --> P[prune]
  T --> N[nothing] --> P
  T --> I[the implementation] --> R[rewrite against behavior, or prune]
```

## Depends on the past

It asserts that removed code stays removed: a deleted feature is absent, or a moved module no longer exists at its old path. Bringing that code back would be a decision, not a regression, so there is nothing to guard.

## Depends on nothing

No change to your code can make it fail, so it is the kind of [[checks-that-can-fail|check that can't fail]].

- It tests the platform: a `<button>` renders, or a click event fires. The browser is already tested.
- It mocks the unit under test, then asserts what the mock returns.
- It asserts what the type system already guarantees.

## Depends on the implementation

It breaks whenever the code changes, even when behavior didn't.

- It asserts private state, internal call order, or which helper was called.
- The expected value repeats the code's own logic, so a wrong formula still passes.

Fix these by asserting a fixed value or something a caller can see:

```diff
 test("applies the discount", () => {
-  const price = 100;
-  expect(applyDiscount(price, 0.2)).toBe(price - price * 0.2);
+  expect(applyDiscount(100, 0.2)).toBe(80);
 });

 test("adds an item to the cart", () => {
   const cart = new Cart();
   cart.add(book);
-  expect(cart._items.length).toBe(1);
+  expect(cart.total()).toBe(book.price);
 });
```

## Pruning

- Delete each test that isn't tied to intended behavior.
- If it also covers something callers rely on, rewrite it against that behavior instead.
- If two tests guard the same behavior, keep one.
- Delete production helpers that exist only for the removed tests, such as a `_resetCacheForTests()` export.

## Pruning at scale

Suites grow back fast when agents write tests. One large repo saw its suite double between two prunes, to 2,556 test files and over 1M lines, and CI got slow and noisy. Most of the bloat fell into four groups:

- narrow edge-case regression tests
- cosmetic or copy assertions
- mock mirrors, which assert what a mock was set up to return
- duplicate rows in table-driven tests

The prune removed about 20,900 of 38,122 executed tests (54.8%). It deleted 436 test files outright and trimmed 1,860 more, about 424k lines. Total suite wall time dropped 46% locally.

To pick tests at that size, every test file was first listed with static signals and baseline timings, then audited in 165 parallel batches.

> [!important]
> When you are done, every test left would fail on a regression, and only on a regression.

This pass fits well into review of agent-written changes, where new tests pile up fastest. See also [[Verification]] and [[agent-friendly-codebase|Agent-Friendly Codebase]].

## Sources

- [prune-tests announcement on X](https://x.com/mazeincoding/status/2122718134679298058)
- [prune-tests skill file](https://github.com/caldoai/skills/blob/main/skills/prune-tests/SKILL.md)
- [Post about tests that assert removed code is gone](https://x.com/sm0olr/status/2120228812243775714)
- [Deleting 21k low-value tests so CI runs faster](https://x.com/theo/status/2129150545424495003)
