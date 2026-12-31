---
title: Engineering Practice
tags: [engineering-practice, hub]
date: 2026-11-06
description: "How a change stays reviewable, and which checks have to pass before anyone relies on it."
---

Engineering practice is how a change gets from "written" to "safe to rely on". Someone has to understand it, a check has to be able to fail it, and a bad merge has to be easy to undo. This matters more when a coding agent writes the change, because writing got cheap but reading did not.

```mermaid
flowchart LR
  Change[change] --> Review[review]
  Review --> Check[check]
  Check --> Merge[merge]
  Merge -. if wrong .-> Revert[revert]
```

## Reading a change

A reviewable change has one purpose you can name in a sentence. Size alone doesn't tell you much: three unrelated one-line edits make a bad change, and a focused feature can still be too big to read in one sitting.

- [[Code Review]]: one purpose per change, a diff view people read, and cheap revert
- [[ai-code-review-pipeline|AI Code Review Pipeline]]: automated layers that read a change before a person does, and keeping review loops short
- [[blast-radius-analysis|Blast Radius Analysis]]: proving what a change breaks outside the diff with runnable code instead of grep

## Showing the change works

A test that just repeats the new code stays green even when the behavior is wrong. Real evidence is something you can look at: a screenshot or recording of the app, an output file, or a property test that tried to break the code. Run fast checks while you work, and the slow, expensive ones when the change is ready to merge.

- [[Verification]]: proving a change works with checks that can actually fail
- [[formal-verification|Formal Verification]]: specs, model checking, proofs, bounded checkers, and layering them with tests
- [[verification-skill|Verification Skill]]: a repo file that tells an agent how to launch the app, drive it and keep proof
- [[agent-friendly-codebase|Agent-Friendly Codebase]]: types, generative tests and expect tests as fast feedback for agents
- [[agent-engineering-principles|Agent Engineering Principles]]: core habits, architecture, verification and delegation rules for coding agents
- [[make-mistakes-impossible|Make Repeated Mistakes Impossible]]: turn mistakes that keep coming back into architecture, types, lints or tests
- [[judgment-to-determinism|From Agent Judgment to Determinism]]: seven layers of checks, from codebase shape to runtime, that leave agents less to decide
- [[ci-test-selection|CI Test Selection]]: run only affected tests on pull requests and keep the full suite before deploy
- [[agent-native-ci|Agent-Native CI]], [[fast-ci|Fast CI Pipelines]]: split job time into waiting, setup and running, then fix the biggest part
- [[ci-job-splitting|Splitting CI Jobs]]: split big jobs into small parallel ones, and the runner limits that make it backfire
- [[ci-spot-runners|CI on Spot Instances]]: self-hosted spot runners from a saved image, with on-demand fallback for long jobs
- [[digital-twin-tests|Headless E2E Tests with Digital Twins]]: user-level tests against stateful fakes of every outside service
- [[profile-first-performance|Profile-First Performance Work]]: profile first, then match each slow spot to a named fix instead of adding a cache

## Checks that can lie

A check that has never gone red proves nothing. [[checks-that-can-fail|Checks That Can Fail]] lists the ways a guard or alert stays green no matter what, and the drill that exposes them. [[tests-that-guard-nothing|Tests That Guard Nothing]] covers the same problem inside a test suite: tests tied to removed code, to nothing, or to the implementation instead of behavior.

## Design and moving data

An interface promises more than its types show, and a database migration is safest in small reversible slices.

- [[interface-hidden-contracts|Hidden Contracts in Interfaces]]: latency, resource use and failures that leak through an abstraction
- [[gradual-data-migration|Gradual Data Migration]]: A/A tests and per-workload switches instead of a big-bang cutover

## How teams are arranged

Who decides what, and how groups are drawn, shapes the systems they build.

- [[centralize-or-distribute|Centralize or Distribute]]: which decisions one group should own for everyone
- [[team-structure|Team Structure]]: teams, guilds, task forces and tribes, plus Conway's Law
- [[onboarding-experienced-engineers|Onboarding Experienced Engineers]]: helping a mid-level hire's ideas land

## Where this meets a model

Some of these ideas show up again on the agent side. [[Agent Harness]] is the loop that proposes edits, [[Evaluation]] scores those edits against fixed tasks, and [[LLM Observability]] tracks the traces and cost of model calls, including a review done by a model.

> [!important]
> Start with [[Code Review]], then [[Verification]]. A clever check can't make a change safe if nobody can understand it.
