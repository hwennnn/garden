---
title: Formal Verification
tags: [engineering-practice]
date: 2026-11-06
description: "Formal methods check that code matches a spec under assumptions; layered with types, tests and empirical runs they shrink what a person still has to review."
---

Formal verification proves properties of a program with math, instead of sampling inputs. It does not guarantee bug-free code. It only shows that the code matches a specification under stated assumptions. Specs come from what people want, not from math. As long as software is built for humans, nothing proves the spec itself is right. A person still has to judge that.

```mermaid
flowchart LR
  Spec[spec and assumptions] --> Checker[formal checker]
  Checker --> Match[code matches spec]
  Match --> Human[human judges the spec]
  Code[running code] --> Empirical[tests and usage]
  Empirical --> Human
```

## Make the state machine obvious

A lot of behavior is an implicit state machine buried in conditionals. Writing that machine down as an explicit statechart shrinks the review surface. The reader checks intent at a higher level: does this match the goal, not every branch in the diff. The same idea shows up in [[Code Review]]: spend attention on whether the change does what was asked, and leave mechanical reading to tools.

## Kinds of checkers

Different tools trade coverage, drift risk and effort:

- **Model checking** (for example TLA+ with TLC) is useful for end-to-end properties of a system. You do not have to write a lot of new verification code. The model is not the running code, so drift is always a risk. Pair it with empirical verification (running the code) to confirm a finding is real.
- **Theorem proving** (for example Lean or Dafny) covers every input for the properties you specified. That takes more code and work than model checking.
- **Bounded model checking** (for example CBMC or Kani) runs on the actual code, so there is no model drift. It only explores up to a fixed number of steps, so it is better at finding bugs than at proving there are none.

Language models are also making machine-checked proofs practical on more code. In one project, Claude wrote Rocq proofs that 239 fuzz-test entry points across 123 open-source libraries never crash or hit memory-safety errors, for every input under 64 MB.

The proofs cover the compiled RISC-V binaries and assume a single-threaded static binary with a fixed memory budget on Linux. Writing them also turned up real bugs fuzzing had missed, such as an out-of-bounds write that only a 20 MB input could trigger. "Verified" only means something next to the exact property and assumptions.

### How do you know what it proves?

A proof can be wrong in the same way a test can. One warning about formal verification: "It could be proving false is true" ([source](https://x.com/RayFernando1337/status/2122117970029592805)). A cheap guard is to make the model replay a real past bug and confirm it fails on that bug, then run it in CI ([[make-mistakes-impossible|Make Repeated Mistakes Impossible]]).

## Layer the defenses

Keep three layers together rather than picking one:

1. **Constraints and guardrails**: types, lint rules, API design, refactoring.
2. **Empirical verification**: tests, evals, real usage.
3. **Formal verification** for the parts that really need it.

None of these catch everything alone. Layered together they catch more and shrink what is left for a person to review. Even if models someday print flawless code, an explicit statechart still helps confirm that the agent understood the intent.

[[Verification]] covers artifacts, local checks and where expensive tests run. [[agent-friendly-codebase|Agent-Friendly Codebase]] covers types and generative tests as fast feedback before any proof work.

## Sources

- [Limits of formal methods, statecharts, and layered verification](https://x.com/poteto/status/2118416074601545968)
- [How do you know what it's proving?](https://x.com/RayFernando1337/status/2122117970029592805)
- [Replay a past bug in a formal model](https://x.com/RayFernando1337/status/2124222002076733869)
- [LLMs are making formal software verification feasible at a much larger scale](https://www.anthropic.com/research/formal-verification)
