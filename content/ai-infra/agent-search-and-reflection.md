---
title: Agent Search and Reflection
description: Inference-time search (Tree of Thoughts, MCTS/LATS, Best-of-N) and verbal reflection—when extra compute beats a single pass, and when self-critique fails.
tags: [ai-infra, agents, reasoning]
date: 2027-01-01
---

When a single linear trajectory is too brittle, an agent can spend extra inference compute to **search** across multiple candidate paths or **reflect** on failed attempts before trying again. Both trade tokens and latency for higher success rates—but only when you have a reliable way to tell a good path from a bad one.

## Inference-time search strategies

Instead of committing to the first action a model proposes, search algorithms branch at hard decisions and prune weak paths:

| Method | How it explores | What scores a branch | Best fit |
|---|---|---|---|
| **Best-of-N** | Sample N independent full solutions, pick the winner | Unit tests, compiler, or verifier model | Code generation and math with cheap verification |
| **Tree of Thoughts (ToT)** | Branch at intermediate steps; explore with BFS or DFS ([Tree of Thoughts](https://arxiv.org/abs/2305.10601)) | Model self-evaluation or heuristic score | Puzzles and structured planning with clear intermediate states |
| **LATS (MCTS for agents)** | Monte Carlo Tree Search using UCT to balance exploration and exploitation, backpropagating rewards ([LATS](https://arxiv.org/abs/2310.04406)) | Real environment feedback (test pass, API result) plus value estimate | Hard multi-step tasks with reversible sandbox environments |

In **LATS** (Language Agent Tree Search), each node is a partial trajectory. The search picks the next node using **UCT** (Upper Confidence Bound for Trees), which favors nodes with high observed reward while still exploring less-visited branches. When a branch hits a real environment check (like a test suite), the score propagates back up the tree to guide future rollouts.

```mermaid
flowchart TD
    R[Root state] --> S1[Candidate A: test fails 2/5]
    R --> S2[Candidate B: test passes 4/5]
    S2 --> S2a[Branch B1: all 5 pass]
    S2 --> S2b[Branch B2: syntax error -> prune]
    S1 -.->|verbal reflection| M[Episodic critique memory]
    M -.->|guides next rollout| S2
```

Notice the hidden requirement for tree search in real-world agents: **reversibility**. Searching five branches on a coding repo is easy if you can clone or snapshot the sandbox (see [[system-design/sandbox-snapshots-and-warm-pools|Sandbox Filesystem Snapshots and Warm Pools]]). Searching five branches that send real emails or charge credit cards is not.

## Reflection: verbal reinforcement learning

**Reflexion** replaces weight updates with natural-language memory ([Reflexion](https://arxiv.org/abs/2303.11366)). After an episode fails, the agent reads its trajectory and the external error signal, writes a short reflection ("I parsed the date as MM/DD instead of ISO-8601, which broke the filter"), stores that reflection in an episodic buffer (see [[agent-memory-architecture|Agent Memory Architecture]]), and retries the task with the reflection in context.

This works remarkably well when the environment gives concrete feedback—a compiler error, a failing assertion, or a 400 HTTP response—because the critique is anchored in an objective fact.

## When self-reflection makes answers worse

A common mistake is adding a generic "review your answer and fix any mistakes" turn with **no external feedback**. Huang et al. showed that without oracle or environment feedback, intrinsic self-correction often *degrades* accuracy: the model second-guesses a correct answer and flips it to a wrong one ([LLMs Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798)).

Use this rule of thumb:

- **Grounded reflection (good):** Critique is triggered by a failing test, typechecker, linter, schema validator, or deterministic verifier.
- **Ungrounded self-critique (risky):** Asking the same model to judge its own open-ended reasoning without new evidence. Prefer an external check or a narrower rubric-based verifier instead.

> [!important]
> Search and reflection are amplifiers for your verifier. With a strong deterministic check (tests, compilers, sandbox state), Best-of-N, LATS, and Reflexion turn extra tokens into big accuracy gains. Without one, they mostly amplify confident mistakes.

## Sources

- [Tree of Thoughts: Deliberate Problem Solving with Large Language Models](https://arxiv.org/abs/2305.10601)
- [Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366)
- [Language Agent Tree Search (LATS)](https://arxiv.org/abs/2310.04406)
- [Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798)
