---
title: Testing Agents and Harnesses
description: What to grade in an agent run, how to test its tools, and how to test the loop around the model with a stub.
tags: [ai-infra, evals]
date: 2026-12-07
---

An **agent eval** gives an agent a real task inside an isolated environment and grades both what it said and what it actually did. Because an agent calls tools over many turns and mutates state as it goes, one small mistake on turn 2 can compound into a broken result on turn 10 ([Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)).

That means you grade more than the final text reply—you also check the tool calls, the resulting database or file state, and the loop around the model.

Anthropic's terms are worth borrowing. A **task** is one test with inputs and success criteria. A **trial** is one attempt. A **grader** scores part of the run. The **transcript** is the full record, and the **outcome** is the final state of the environment. A flight agent may say "Your flight has been booked", but the outcome is whether a reservation exists in the database. When you evaluate an agent, you are testing the [[agent-harness|harness]] and the model together ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)).

```mermaid
flowchart LR
  Task --> Run[Agent run in a clean environment]
  Run --> Outcome[Final state]
  Run --> Calls[Tool calls]
  Run --> Transcript[Transcript: turns, tokens, cost]
  Outcome --> Graders
  Calls --> Graders
  Transcript --> Graders
  Graders --> Score
```

## What to grade

| Layer | Question | Typical grader |
|---|---|---|
| Outcome | Did the environment end in the right state? | Code: check the database or files |
| Tool calls | Were the right tools called with valid arguments? | Code: tools used, parameters |
| Transcript | How many turns, tokens and seconds did it take? | Code: counts and limits |
| Quality | Was the tone right? Was the answer grounded? | Model with a rubric, checked against people |

Anthropic lists tool-call verification, outcome verification and transcript analysis among the code-based graders. Those graders are fast and objective, but they can reject valid variations ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). So don't demand one exact tool sequence unless the order is a real requirement. Several paths can be correct ([Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)). [[llm-judges|LLM Judges]] covers the model-graded layer.

## Testing the tools

Anthropic calls a tool a contract between deterministic code and a non-deterministic agent. The agent may call it, skip it, or misread it ([Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)). Test it with the agent in the loop.

1. Write realistic tasks that need several tool calls. "Schedule a meeting with Jane next week, attach last meeting's notes and book a room" is a strong task. "Schedule a meeting with reader@example.com next week" is a weak one.
2. Pair each task with a check on the outcome.
3. Record accuracy, runtime, number of tool calls, tokens and tool errors.
4. Read the numbers. Many redundant calls suggest page sizes or limits need tuning. Many invalid-parameter errors suggest the description needs to be clearer.
5. Keep a held-out set so you don't overfit the tool descriptions to your test tasks.

That list follows the process in [Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents).

## Testing the harness itself

The loop around the model is ordinary code, so test it like code. Replace the model with a script that returns fixed replies. No network is involved, and the run is the same every time.

```python
msgs = [{"role": "user", "content": "go"}]
calls = iter([
    {"text": "", "tool_calls": [{"id": "1", "name": "rm_rf", "args": {}}]},
    {"text": "", "tool_calls": [{"id": "2", "name": "read_file", "args": {"nope": 1}}]},
    {"text": "done", "tool_calls": []},
])
out = run_turn(lambda _: next(calls), msgs, [])
assert out == "done"
assert "unknown tool" in msgs[2]["content"]   # a result for call 1
assert "TypeError" in msgs[4]["content"]      # a result for call 2

loop = lambda _: {"text": "", "tool_calls": [{"id": "1", "name": "shell", "args": {"cmd": "true"}}]}
assert run_turn(loop, [{"role": "user", "content": "go"}], [], max_steps=3) == "stopped: step limit"
```

The loop is the one from [[minimal-coding-agent|Build a Minimal Coding Agent]]. Things worth a stub test:

- An unknown tool or bad arguments produce an error result, not a crash.
- A runaway loop stops at the step limit.
- Every call ID gets a result, even when one call in a group fails.
- A denied tool never runs ([[agent-guardrails|Agent Guardrails]]).
- A reloaded session holds the same history.
- A slow command is cut off.

If the stub run fails, the bug is in the harness. If it passes and the real model still fails, look at the prompt, the tool descriptions or the model.

### Benchmarking the harness on real tasks

When comparing agent harnesses on coding tasks, grade them against real repository edits and existing test suites rather than model judges. A benchmark on a multi-million-line codebase found two things ([coding-agent harness benchmark](https://www.databricks.com/blog/benchmarking-coding-agents-databricks-multi-million-line-codebase)): per-token price is a poor proxy for task cost (a model ~1.7× cheaper per token cost $2.09/task vs $1.94/task because it used 1.9× more tokens and solved fewer tasks), and a leaner harness often beat heavier ones on the same model.

## Run each task more than once

Model output varies, so run several trials. Two numbers help. **pass@k** is the chance of at least one success in k tries. **pass^k** is the chance that all k succeed. With a 75% success rate per trial, three trials all pass about 42% of the time (0.75³). Use pass^k when users expect it to work every time ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). The τ-bench paper introduced pass^k and found that even strong function-calling agents were inconsistent across repeated trials ([τ-bench](https://arxiv.org/abs/2406.12045)).

Start small. Anthropic suggests 20 to 50 simple tasks drawn from real failures. A 0% pass rate across many trials usually means a broken task, not an incapable agent ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). Keep two kinds of suite: capability evals that start with a low pass rate, and regression evals that should stay near 100%.

> [!important]
> Grade the final state of the environment, not what the agent says it did.

[[agent-scenario-evals|Multi-Tool Scenario Evals]] works through one full example. [[evaluation|Evaluation]] and [[eval-harness|Eval Harness]] cover the wider practice.

## Sources
- [Benchmarking coding agents on a multi-million-line codebase](https://www.databricks.com/blog/benchmarking-coding-agents-databricks-multi-million-line-codebase)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
- [τ-bench](https://arxiv.org/abs/2406.12045)
