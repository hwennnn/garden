---
title: Verification
tags: [engineering-practice]
date: 2026-11-06
description: "Checks that catch real failures: an artifact or a recording, fast local checks, and expensive tests only when the change is ready."
---

Verification is the evidence that a change does what was asked. A passing test that just restates the code isn't that evidence: it passes today, breaks on the next refactor, and you spend the time fixing the test instead of the bug.

```mermaid
flowchart LR
  Local[local checks] --> Ready[ready change]
  Ready --> Expensive[expensive checks]
  Expensive --> Artifact[artifact]
```

## Evidence of behavior

Prefer an end-to-end check that leaves a repeatable artifact. For a visible feature, a screenshot or a short screen recording is the artifact. A [[verification-skill|verification skill]] writes down how an agent launches and drives the app to get one. A diff with no recording is a claim that the screen did the right thing. If a component has to be tested alone, write down the ways it can fail before writing the test. Tests written after the code, by a model that just wrote the code, tend to encode the code.

For concurrent code, you can write a separate model of what is allowed to happen and have a checker explore every interleaving. That finds bugs a few hand-picked examples miss. It still doesn't replace the artifact that shows this change works.

## Where each check runs

Checks you can run in a terminal, like types, lint and a focused unit test run, belong before the push. An instruction file can require them. The shared run then spends its minutes on tests and the build once the change is ready, instead of failing the same type error hundreds of times a month.

On every commit, keep the run under a few minutes: review bots, lint, types, and unit tests. Put integration and end-to-end tests ([[digital-twin-tests|digital twins]] help here) on the merge queue, and run more of them, not fewer, once agents raise the volume of changes. If that combined check fails, an agent can open a follow-up change. A staging pass can look for behavior a fixed script will not name, including a migration that locks a database or a config change that only shows up with real state.

Run a job when its inputs changed, not on every commit. Shard tests by how long they take so the runners finish together. Cache the package store and the build outputs between runs.

One small team reports 50 or more checks per pull request with a target under three minutes, agents taking the first pass on customer issues, error reports, and anomalous traces, and scheduled morning jobs that fix flaky tests, slow endpoints, and dead code in the background ([n0w00j on X](https://x.com/n0w00j/status/2113009511728599366)).

## Why the machines are still slow

Cheap machines don't fix a slow pipeline on their own. Most of a run is avoiding work the last run already did, so the bottlenecks are elsewhere:

- The git host needs a fast network link to the runners.
- Restoring a workspace should use a snapshot, not a fresh copy.
- Package caches need a fast shared filesystem.
- Compilers use every core, so packing too many jobs on one machine slows each build even if the hourly price looks good.

[[Code Review]] is the human reading that these checks do not replace. [[Evaluation]] is the pinned task for a model application, which is a different oracle from a unit test. [[Agent Harness]] is where a failed check has to stop the loop instead of being narrated away.

## Proofs instead of tests

Formal verification proves a property for every input instead of sampling inputs. It only shows the code matches a spec, under some assumptions. A person still has to judge whether the spec is right. In practice you stack the layers: types and lint everywhere, tests, evals and real usage on top, and formal proofs only for the parts that need them. [[formal-verification|Formal Verification]] covers model checking, theorem proving, bounded checkers, and that layering in more detail.

Before trusting any check, make it fail once: see [[checks-that-can-fail|Checks That Can Fail]].

## Sources

- [Tests that restate the code](https://x.com/RayFernando1337/status/2102927565778522610)
- [A recording before review](https://x.com/BHolmesDev/status/2113388437994623165)
- [A recording for each feature](https://x.com/nutlope/status/2114445139800461618)
- [Types and lint before the shared run](https://x.com/0xKoller/status/2113621964967333930)
- [Fast checks, then the merge queue](https://x.com/0xrwu/status/2113402900370125290)
- [Selective tests and caches](https://x.com/seedelano/status/2113012239959499100)
- [CI is caching and bandwidth](https://x.com/diptanu/status/2113295809118925159)
- [A model that found bugs](https://x.com/MaiYangAI/status/2111970685862170901)
- [Fast CI and background fixes](https://x.com/n0w00j/status/2113009511728599366)
- [Plan for formal verification](https://x.com/0xdoug/status/2113414705687756967)
