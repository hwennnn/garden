---
title: Agent-Friendly Codebase
description: Coding agents improve with fast, precise feedback, so types, generative tests and printed expectations make a codebase easier for them to change safely.
tags: [engineering-practice]
date: 2026-10-27
---

An agent-friendly codebase is one that tells a coding agent quickly and precisely when it got something wrong. Agents work by trying something and reading the result, so the tools that help careful people (types, strong tests, checked rules) help even more when a model writes the code.

```mermaid
flowchart LR
  Edit[agent edit] --> Types[type checker]
  Types --> Props[property tests and fuzzing]
  Props --> Expect[expect tests]
  Expect --> Review[human review]
  Types -. error .-> Edit
  Props -. failing input .-> Edit
  Expect -. diff .-> Edit
```

## Types as feedback

Types give feedback before anything runs. The best use is to make illegal states impossible to write down. If the type system can't express a bad state, a rule like "a closed order has no pending items" holds across the whole codebase, not just in the files the agent happened to read.

## Tests that search for bugs

Example tests check the cases someone thought of. Generative tests look for the ones nobody did:

- **Property-based tests** state a rule that must hold for every input and generate many inputs to try to break it.
- **Fuzzing** throws malformed or random input at code to find crashes.
- **Deterministic simulation testing** runs the full system under a controlled, replayable schedule, so a rare failure can be reproduced exactly.

## Expect tests

An expect test just prints what the code does and stores that output in the test. When behavior changes, the test shows a diff of the printed output. This works like the fixture tests compilers use. It makes behavior easy to read and shrinks what a reviewer has to look at to the part of the output that changed.

## Formal methods get cheaper

Formal proofs used to be very expensive. The seL4 microkernel is about 8,700 lines of C. Proving it took around 25 person-years, with 23 lines of proof for every line of C. Agents change that cost, so proofs become worth it for more code ([[verification|Verification]]).

> [!important]
> Make the cheapest check that can catch a mistake the one an agent hits first.

Related: [[judgment-to-determinism|From Agent Judgment to Determinism]], [[make-mistakes-impossible|Make Repeated Mistakes Impossible]], [[delegating-to-agents|Delegating to Agents]], [[code-review|Code Review]], [[frontend/react-local-state|React Local State]] (lint rules that steer agents away from piles of `useState`).

## Sources

- [Notes on a talk about improving a codebase for agents](https://x.com/poteto/status/2114626630429913383)
- [The talk](https://www.youtube.com/watch?v=rUYP4C29yCw)
