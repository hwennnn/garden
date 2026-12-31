---
title: Agent Budgets
description: Admit a run against a reserved upper bound on cost and tokens, record the actual charge, and release the difference.
tags: [ai-infra]
date: 2026-10-26
---

An agent budget caps what a run may spend before it starts. A run burns tokens, tool fees and time before you know how it ends. So you check the worst case up front instead of reading the bill afterwards. Each call has two budgets: the **context budget** (how many input tokens fit) and the **money budget** (what the run may spend).

## Context budget

$$
B_{input} = W - R_{output} - O_{protocol} - M_{safety}
$$

$W$ is the model's context window. $R_{output}$ is the tokens kept free for the reply, $O_{protocol}$ is the overhead of messages, tools and schemas, and $M_{safety}$ is a margin in case your token count is a little off. With $W = 16{,}000$, $R_{output} = 2{,}000$, $O_{protocol} = 600$, and $M_{safety} = 400$, the allowed input is 13,000 tokens. This number decides whether a call may start. It isn't the bill, so still trust the provider's own errors and usage numbers. When the input is too big, you either **compact** it (replace old history with a shorter summary that keeps the important parts) or **truncate** it (cut content with nothing in its place). See [[state-context-and-memory|State Context and Memory]].

## Reserve, then release

$$
R_{max} = F_{max} + N_{in,max} P_{in,max} + N_{out,max} P_{out,max} + \sum_{j=1}^{M_{max}} C_{tool,j,max}
$$

$R_{max}$ is the most the run could cost: the fixed fee, the most input and output tokens at their prices, and the most tool calls. The harness starts a run only when $R_{max}$ fits the remaining balance. It holds that amount aside, and when the run ends it gives back $R_{max} - C_{actual}$, where $C_{actual}$ is what the run really cost. You only learn $C_{actual}$ afterwards, so it can't decide whether to start.

| Term | Maximum | Actual |
|---|---|---|
| Fixed charge | \$0.004 | \$0.004 |
| Input tokens at \$0.000002 | 20,000 → \$0.040 | 12,000 → \$0.024 |
| Output tokens at \$0.000008 | 4,000 → \$0.032 | 2,500 → \$0.020 |
| Tools | 3 × \$0.006 → \$0.018 | 2 × \$0.005 → \$0.010 |
| **Total** | **\$0.094 reserved** | **\$0.058 charged, \$0.036 released** |

With a \$0.05 balance, this run can't start. Give cached-token discounts, retries and fees their own terms in the formula so none of them get lost.

## Why long goals are hard

A "keep going until the goal is met" command looks simple, but it isn't. It needs a way to tell when the goal is met, clear acceptance criteria, saved state, error handling and budget control. It also needs compaction that never drops the task itself and doesn't break prompt-cache hits ([why a goal command is hard](https://x.com/LinearUncle/status/2103689404133089484)). Save a checkpoint after each step, so a run stopped by its budget can pick up where it left off instead of starting over.

> [!important]
> Decide whether to start using the worst-case cost, then charge the real cost. If you can only stop a run after it overspends, it has no budget.

Related: [[agent-harness|Agent Harness]], [[llm-observability|LLM Observability]], [[agent-guardrails|Agent Guardrails]].

## Sources

- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [Why a goal command is hard](https://x.com/LinearUncle/status/2103689404133089484)
