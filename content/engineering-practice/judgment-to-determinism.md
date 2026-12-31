---
title: From Agent Judgment to Determinism
description: A layered list of techniques that move decisions out of an agent's judgment and into code, from codebase shape and static analysis down to runtime checks.
tags: [engineering-practice]
date: 2026-12-24
---

Pushing judgment into **determinism** means letting plain, predictable code—not an AI model's opinion—decide whether a change is right. For example, instead of asking an agent in a prompt "please remember to validate user IDs," you make the function take a `ValidatedUserId` type so wrong code fails to compile. Each check you move into the codebase makes agent results more predictable and saves tokens, because the codebase governs itself as the team's shared memory ([source](https://x.com/poteto/status/2130101150418346219)). You also own it, so it doesn't tie you to any vendor.

The layers below run from the cheapest, earliest checks to the ones that only see production. Agent judgment comes last, for the small set of things no tool can decide.

```mermaid
flowchart TD
  S[1 - Codebase shape] --> A[2 - Static analysis]
  A --> T[3 - Testing]
  T --> F[4 - Formal methods]
  F --> R[5 - Runtime]
  R --> L[6 - Feedback loop]
  L --> J[7 - Agent judgment]
```

## 1. Codebase shape

Make the right thing the easy thing. Use types to make illegal states impossible to write, including refinement types. Keep deep modules with clear boundaries. Make repo-wide changes with codemods that edit the syntax tree, not find-and-replace. Delete dead code and legacy APIs so agents can't copy the wrong pattern ([[agent-friendly-codebase|Agent-Friendly Codebase]]).

## 2. Static analysis

These catch problems before anything runs: type checking, custom lint rules, formatters, architecture and import-boundary checks, dependency rules, and dead-code and unused-export detection ([[make-mistakes-impossible|Make Repeated Mistakes Impossible]]).

## 3. Testing

Tests check behavior on examples. Favor integration and end-to-end tests over unit tests, then add:

- snapshot and golden tests
- property-based testing and fuzzing
- model-based, differential (two implementations compared) and contract tests
- mutation testing, which checks whether your tests would catch a bug at all ([[tests-that-guard-nothing|Tests That Guard Nothing]])

## 4. Formal methods

These prove behavior on all inputs, not just examples: model checking with TLA+, proof assistants such as Lean or Coq, SMT solvers such as Z3, and design by contract ([[formal-verification|Formal Verification]]).

## 5. Runtime

These check what really happens in production: runtime verification, assertions and invariants, deterministic simulation testing (as pioneered by [FoundationDB](https://apple.github.io/foundationdb/testing.html)), record and replay, tracing, feature flags and canary releases.

## 6. The feedback loop

This makes every layer above usable by an agent: CI gates, hermetic and reproducible builds, sandboxed environments, fast test loops, and evals ([[fast-ci|Fast CI Pipelines]]).

## 7. Agent judgment

Rules, skills, prompts and code review cover only what no layer above can decide. Treat them as temporary patches that shrink as deterministic checks and stronger models absorb them ([source](https://x.com/poteto/status/2130075631274623336)). Because they are not deterministic, they need evals to show they improve outcomes ([[agent-skills|Agent Skills]]).

> [!important]
> Before writing a new rule or skill for an agent, check whether a type, lint or test could enforce it instead.

Related: [[agent-engineering-principles|Agent Engineering Principles]], [[blast-radius-analysis|Blast Radius Analysis]].

## Sources

- [List of techniques from a talk on agent outcomes](https://x.com/poteto/status/2130046873268334977)
- [The talk](https://www.youtube.com/watch?v=O_zcc6Xl12g)
- [Codebase as shared memory for teams](https://x.com/poteto/status/2130101150418346219)
- [Rules and skills as temporary patches](https://x.com/poteto/status/2130075631274623336)
- [FoundationDB Simulation and Testing](https://apple.github.io/foundationdb/testing.html)
