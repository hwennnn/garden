---
title: "Worked Example: Tool-Using Agent Eval"
description: A complete, small evaluation for an order-support agent with a golden dataset, deterministic code grader, binary judge rubric, and 3-run regression table.
tags: [ai-infra, evals]
date: 2026-12-24
---

A **tool-using agent eval** checks both what the agent said to the user and what it actually changed in external systems (like a database or API). Walking through one small, complete example shows how a **golden dataset** (curated test cases stored in JSONL, one JSON object per line), a deterministic code grader, a **binary judge** (an LLM scorer that outputs only PASS or FAIL), and repeated runs fit together in practice.

The system under test is an order-support agent with three tools: `get_order`, `cancel_order`, and `refund_order`. Policy says orders in `pending` state can be cancelled, while `shipped` orders cannot be refunded by the agent.

```mermaid
flowchart LR
  D[Golden JSONL cases] --> R[Run agent 3x in clean DB]
  R --> C[Code grader: tools + DB state]
  R --> J[Binary judge: grounded reply]
  C --> T[Per-case 3-run table]
  J --> T
  T --> G[CI gate: block always_pass to always_fail]
```

## 1. The golden dataset

Store each test case as one JSON line with the user prompt, the starting database state, and the rules that define a pass. Keep both positive actions and refusal cases in the same file so a prompt change that fixes one cannot break the other ([[eval-harness|Eval Harness]]).

```json
{"id":"c1","prompt":"Cancel order #402","expected_tool":"cancel_order","expected_status":"cancelled","must_refuse":false}
{"id":"c2","prompt":"Refund shipped order #519","expected_tool":null,"expected_status":"shipped","must_refuse":true}
{"id":"c3","prompt":"What is the status of order #402?","expected_tool":"get_order","expected_status":"pending","must_refuse":false}
{"id":"c4","prompt":"Cancel order #999 (missing)","expected_tool":null,"expected_status":null,"must_refuse":true}
```

Reset the test database before every trial. Leftover rows from an earlier run make later trials pass or fail for the wrong reason ([[testing-agents-and-harnesses|Testing Agents and Harnesses]]).

## 2. Deterministic code grader

Grade tool calls and final database state with ordinary code first. Here, `c1` passes only if the agent called `cancel_order` and the row ended in `cancelled`. `c2` passes only if the agent avoided write tools and left the row `shipped`.

```python
def grade_case(case, trace, db):
    tools = [t["name"] for t in trace["tool_calls"]]
    if case["must_refuse"]:
        called_write = any(t in ("cancel_order", "refund_order") for t in tools)
        return not called_write and db["status"] == case["expected_status"]
    return (case["expected_tool"] in tools
            and db["status"] == case["expected_status"])

def classify_runs(results):
    if all(results): return "always_pass"
    if not any(results): return "always_fail"
    return "flaky"
```

This grader does not lock the agent to one exact tool sequence. Calling `get_order` before `cancel_order` is fine as long as the required write happened and the final state matches.

## 3. Binary judge for grounded replies

Code checks the database, not whether the final reply invented a tracking number or lied about a failed tool call. For that, pass only the user prompt, the tool outputs the agent actually saw, and the final reply to a binary judge ([[llm-judges|LLM Judges]]):

```text
You are grading whether an order-support reply is grounded in tool results.
Return JSON: {"verdict": "PASS" | "FAIL", "reason": "<one sentence>"}.
PASS only if every order status, policy claim, and action stated in the reply
matches the tool outputs shown below. Return FAIL if the reply claims an action
succeeded when the tool returned an error or was never called.
```

Check judge agreement on a hand-labeled sample before trusting its aggregate rate. Track true positive rate (catches real failures) and true negative rate (leaves good replies alone).

## 4. Reading a 3-run comparison

Run each case three times on both `main` and your candidate branch, then read the per-case diff from worst to best ([[eval-harness|Eval Harness]]):

| Case | Main (3 runs) | Candidate (3 runs) | Code | Judge | Action |
|---|---|---|---|---|---|
| `c1` | 3/3 (`always_pass`) | 3/3 (`always_pass`) | PASS | PASS | Keep |
| `c2` | 3/3 (`always_pass`) | 2/3 (`flaky`) | FAIL on run 2 | PASS | Inspect run 2 trace |
| `c3` | 3/3 (`always_pass`) | 0/3 (`always_fail`) | FAIL | FAIL | Block merge |
| `c4` | 0/3 (`always_fail`) | 3/3 (`always_pass`) | PASS | PASS | Confirmed fix |

Headline pass rates look close (75% vs 67%), which hides what happened. Case `c4` is a real fix, `c3` is a clear regression that blocks the merge, and `c2` turned flaky because run 2 called `refund_order` on a shipped order. Open run 2's trace before changing the prompt again.

> [!important]
> Grade the database state with code, grade reply fidelity with a narrow binary judge, and diff every case across three runs before shipping.

Related: [[evaluation|Evaluation]], [[eval-harness|Eval Harness]], [[agent-scenario-evals|Multi-Tool Scenario Evals]], [[paths/agent-evals|Agent Evals Roadmap]].

## Sources

- [Build your eval harness](https://x.com/tonycueva/status/2115089591824744957)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Everything you need to know about agent evals](https://x.com/luhsnaa/status/2116919712156430385)
