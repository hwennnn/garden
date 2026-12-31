---
title: Agent Evals Roadmap
description: A stage-by-stage path from reading your first traces to building calibrated judges, trajectory graders, CI regression gates, and online monitoring.
tags: [roadmap, ai-infra, evals]
date: 2026-12-24
---

**Agent evaluation (evals)** is the practice of testing an AI agent on real tasks so you can see whether a prompt, tool, or model change actually improved it—without silently breaking old behavior or blowing up your token bill.

Start at Stage 0 even if you have never built an eval before. Work through these six stages in order: each stage builds directly on the files and tests you created in the one before.

```mermaid
flowchart LR
  S0[0: Prerequisites] --> S1[1: Error analysis & goldens]
  S1 --> S2[2: Code graders & judges]
  S2 --> S3[3: Trajectories & scenarios]
  S3 --> S4[4: Stats, CI & hill-climbing]
  S4 --> S5[5: Traces, online & retrieval]
```

## Stage 0: Prerequisites

**What to learn:** How an agent loop calls tools, manages context, and records runs—so you know which layer broke when a score drops.

**Read in order:**
- [ ] [[ai-infra/agent-harness|Agent Harness]]: the loop, tools, and stop rules around a model
- [ ] [[ai-infra/structured-output|Structured Output]]: constraining model outputs to valid schemas
- [ ] [[ai-infra/retrieval-and-grounding|Retrieval and Grounding]]: separating retrieval, grounding, and citation checks
- [ ] [[ai-infra/llm-observability|LLM Observability]]: putting retrieval, model calls, tools, cost, and outcome on one trace

**Hands-on exercise:** Run a small tool-using agent on 5 tasks and save the full transcript (prompts, tool calls, tool outputs, token counts, final reply) as **JSONL** (newline-delimited JSON, one JSON object per line).

**You're done when:** You can open any failed run and point to the exact turn and tool call where it went off track.

## Stage 1: Error analysis and golden datasets

**What to learn:** How to find real failure modes by reading traces before writing metrics, and how to turn them into a clean baseline dataset split into capability and regression sets.

**Read in order:**
- [ ] [[ai-infra/error-analysis|Error Analysis]]: reading ~100 traces by hand, naming failure modes, and deleting unnecessary checks
- [ ] [[ai-infra/evaluation|Evaluation]]: assertions, offline judges, online checks, and the four properties of a good eval

**Hands-on exercise:** Read 30 real or realistic traces, mark each PASS or FAIL with a one-line note on the first mistake, group the failures into 3–5 types, and build a **PII-scrubbed** (personally identifiable information removed) golden set of 20–50 cases with expected outcomes.

**You're done when:** Your failure categories come from observed traces (not vague adjectives like "helpful") and every golden case has a binary pass rule two people agree on.

## Stage 2: Code graders, calibrated judges, and your first full eval

**What to learn:** When to write deterministic code assertions vs binary LLM judges, how to calibrate judges with **TPR/TNR** (true positive rate and true negative rate—how often the judge agrees with humans on passes and fails) and bias checks, and how to wire a runnable eval end to end.

**Read in order:**
- [ ] [[ai-infra/llm-judges|LLM Judges]]: binary rubrics, TPR/TNR calibration, position/verbosity bias, and held-out validation
- [ ] [[ai-infra/worked-tool-agent-eval|Worked Example: Tool-Using Agent Eval]]: a complete dataset, code grader, binary judge prompt, and 3-run diff table

**Hands-on exercise:** Build the worked example (or adapt it to your own tool-using agent): write deterministic checks for tool calls and final state, add one binary LLM judge for groundedness, and measure the judge's TPR and TNR against 20 hand-labeled runs.

**You're done when:** Re-running the grader twice on the same outputs gives identical verdicts, and your judge clears your agreement bar on labels it was not tuned on.

## Stage 3: Grading agent trajectories, tools, and hostile environments

**What to learn:** Checking the steps and final environment state—not only the final reply—plus multi-turn memory, simulated users, fault-injecting mocks, and sandbox execution.

**Read in order:**
- [ ] [[ai-infra/testing-agents-and-harnesses|Testing Agents and Harnesses]]: grading outcomes, tool calls, transcripts, and testing the loop with a stub model
- [ ] [[ai-infra/agent-scenario-evals|Multi-Tool Scenario Evals]]: end-to-end multi-turn tasks with a simulated user and clean environment per trial
- [ ] [[ai-infra/agent-benchmarks-and-replay|Agent Benchmarks and Replay]]: recorded replay, simulated environments, and public benchmarks
- [ ] [[ai-infra/agent-eval-coverage|Agent Eval Coverage]]: step graders, fault-injecting mocks, 20-turn constraint retention, fuzzing, and cost curves

**Hands-on exercise:** Add a mock tool server that injects 500 errors and malformed JSON on 20% of calls, plus a 10+ turn test that sets a constraint in turn 2 and verifies the agent still obeys it near the end.

**You're done when:** Your suite catches a run that produced the right final text after calling the wrong write tool, and catches an agent that drops an early constraint or crashes on a tool timeout.

## Stage 4: Honest numbers, CI gates, and hill-climbing

**What to learn:** Separating real gains from noise with confidence intervals and paired diffs, gating pull requests without alert fatigue, switching models safely, and hill-climbing without overfitting.

**Read in order:**
- [ ] [[ai-infra/comparing-eval-scores|Comparing Eval Scores]]: confidence intervals, paired comparisons, and the detection floor
- [ ] [[ai-infra/eval-harness|Eval Harness]]: 3-run harnesses, per-case diffs, and CI merge gates
- [ ] [[ai-infra/eval-driven-hillclimbing|Eval-Driven Hill-Climbing]]: train/test splits, noise-floor checks, and single-change patch loops
- [ ] [[ai-infra/switching-agent-models|Switching to a Weaker Model]]: evaluating the model and harness together when swapping models

**Hands-on exercise:** Wire a CI job that runs your golden set 3 times per PR and blocks the merge only when a case flips from `always_pass` to `always_fail` (or errors out). Then split your cases into train/test and run two hill-climbing rounds on your system prompt or tool descriptions.

**You're done when:** Your CI report prints per-case regressions alongside confidence intervals, and you have reverted at least one change that improved train but stalled on the held-out test set.

## Stage 5: Traces to evals, online monitoring, and specialized evals

**What to learn:** Turning live OpenTelemetry traces into datasets, indexing eval labels over millions of traces, grading web search and retrieval end to end, and closing the loop for self-improving agents.

**Read in order:**
- [ ] [[ai-infra/trace-to-eval-pipeline|Trace-to-Eval Pipeline]]: OTel GenAI spans, online sampled checks, PII scrubbing, and promoting failures to goldens
- [ ] [[ai-infra/evals-as-indexes|Evals as Indexes]]: attaching eval labels to traces so search agents can filter by behavior
- [ ] [[ai-infra/web-search-and-retrieval-evals|Web Search and Retrieval Evals]]: evaluating search + extract + model stacks on failure classes and cost per resolved task
- [ ] [[ai-infra/self-improving-agent-loops|Self-Improving Agent Loops]]: worker/checker/improver loops with blind A/B testing for skill edits

**Hands-on exercise:** Emit OpenTelemetry GenAI spans (`invoke_agent`, `execute_tool`) from your agent, route 5% of runs to a shadow or online grader, and build a one-command script that scrubs a failed trace and appends it to your golden JSONL file.

**You're done when:** A newly discovered failure in live traffic can be scrubbed, labeled, and turned into a permanent CI regression check in under five minutes.

## Sources

- [12 agent eval projects](https://x.com/suraj_sharma14/status/2132090660693983418)
- [Agent evals study checklist](https://x.com/suraj_sharma14/status/2081273315901964705)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Inspect AI evaluation framework](https://inspect.aisi.org.uk/)
