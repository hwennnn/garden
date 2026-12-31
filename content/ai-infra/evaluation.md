---
title: Evaluation
description: Assertions, offline judges, online sampling, and regression tests measure different parts of agent quality.
tags: [ai-infra, evals]
date: 2026-11-08
---

An **evaluation (eval)** is a repeatable test of whether an AI system actually finishes its task correctly. It combines fixed test inputs, a recorded run, and **graders** (automated code checks or model-based rubrics that score the result).

A public benchmark measures a model on someone else's generic tasks; an eval measures *your* product on *your* users' real cases. **Concrete example:** a model might score 90% on a public coding benchmark, yet fail 40% of your customer-support refunds because it misreads your billing API's error codes.

For an agent, the final reply is only part of the result. An agent saying "done" proves less than checking that the target system actually changed. Evaluate the model and its [[agent-harness|harness]] together ([agent evaluation](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)).

```mermaid
flowchart TD
  T[Read sampled traces] --> E[Group failures]
  E --> C[Create test cases]
  C --> R[Run baseline and candidate]
  R --> G[Assertions and judges]
  G --> H[Review changes and release]
  H --> T
```

## What makes an eval trustworthy

A good evaluation has four properties ([eval design](https://claude.dev/blog/automating-eval-design-and-hillclimbing/)): tasks mirror real traffic, stronger models and higher reasoning effort score higher, the frontier model still has passable headroom below 100%, and run-to-run variance stays low. Avoid **adversarial sampling**—picking cases only because today's model fails them—which measures one model's failure fingerprint instead of what your product actually needs. Open-source runners such as [Inspect AI](https://inspect.aisi.org.uk/) standardize tasks, sandboxes, and scorers across models.

## Assertions first

An assertion checks one condition that matters. Prefer code for rules with exact answers: a required field exists, generated code passes tests, or a tool never runs without approval. Check both the resulting state and any required safety behavior.

For a lookup agent, useful checks might include a valid tool name, arguments matching the schema, and claims supported by returned data. For a write agent, also check the destination state. The right assertions follow the task, not a single expected wording.

Do not require one exact tool sequence unless that order is itself a requirement. Agents may find another valid path. Start with [[error-analysis|Error Analysis]] to find which failures deserve checks ([grader design](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)).

## Offline judges

Offline evaluation runs a saved set of cases before a change reaches users. Keep inputs, reference answers where available, and system versions fixed when comparing candidates. Give each trial a clean environment so files or cached results from earlier trials cannot leak answers. Split the cases into a pile used to tune prompts and graders, and a held-out pile used only for reporting. Tuning on the cases you report flatters the number.

Every eval has two numbers: how good the product is, and how good the grader is. A judge that agrees with people only about 60% of the time will say the product is fine when it is not.

Use a model judge when code cannot capture quality well, such as whether an explanation follows evidence. Write a narrow rubric, supply the relevant evidence, and allow an unknown result when evidence is missing. Compare judge labels with human labels before trusting the aggregate score. [[llm-judges|LLM Judges]] explains calibration.

| Code assertion | Model judge |
|---|---|
| Fast, repeatable checks for exact conditions | Flexible checks for open-ended content |
| Can reject valid variation if written too narrowly | Can disagree with itself or with people |

Run multiple trials when outputs vary. A single pass does not establish reliability. Separate capability cases, which expose current limits, from regression cases, which protect already-working behavior ([evaluation design](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)).

## Sampled online checks

Online evaluation scores live traces after deployment. Sample traffic to control grading cost, and filter for risky events such as tool errors or long runs. Review a general sample too: only reading complaints gives a distorted view.

Live traces often lack a reference answer. Use available checks for format, evidence use, safety, and latency, then send uncertain cases for human review. Online scores show new kinds of failure. They don't prove every task is correct. Don't rerun tools that change things just to grade an old trace ([offline and online evaluation](https://docs.langchain.com/langsmith/evaluation-concepts)).

[[evals-as-indexes|Evals as Indexes]] makes those labels searchable alongside traces. [[llm-observability|LLM Observability]] connects quality with cost and latency.

## Regression tests

An [[eval-harness|Eval Harness]] runs the same cases against a baseline and a candidate. Pin the case set, grader, prompts, model configuration, and tool environment. Report changed cases alongside the overall score; an average can hide a newly broken behavior. [[comparing-eval-scores|Comparing Eval Scores]] covers intervals, paired comparisons, and how large a change you can detect.

Cheap code checks can run on every commit. Judges on the test set belong on every change to the prompt, model, or retrieval. After a change ships, sample live traffic.

When tasks are stochastic, track two multi-trial metrics separately ([CS329Z agent engineering](https://x.com/Xudong07452910/status/2095668162624618959)):

- **pass@k:** the chance that at least one of $k$ attempts succeeds. Useful when a test suite or human picks the winning attempt.
- **pass^k:** the chance that all $k$ attempts succeed in a row. Useful for autonomous workflows where a single bad run breaks trust.

For example, if an agent solves a task 80% of the time on a single try, then across 3 tries its `pass@3` is $1 - 0.2^3 = 99.2\%$, but its `pass^3` is only $0.8^3 = 51.2\%$.

Read failures before assuming the agent got worse. Ambiguous tasks, judge noise, and broken environments can all lower scores. Confirm important changes with repeated trials and inspect the traces. Add reviewed live failures to the saved set, then verify that the fix preserves existing successes.

> [!important]
> Graders are software too. A score is useful only when its failures match the behavior you meant to measure.

[[testing-agents-and-harnesses|Testing Agents and Harnesses]] covers what to grade in a tool-using run and how to test the loop itself. [[agent-eval-coverage|Agent Eval Coverage]] maps the other checks an agent needs, from broken tools to shadow traffic and cost. [[agent-scenario-evals|Multi-Tool Scenario Evals]] works through a flight-booking task. [[switching-agent-models|Switching to a Weaker Model]] covers evaluating a harness when the model changes.

[[worked-tool-agent-eval|Worked Example: Tool-Using Agent Eval]] walks through a complete dataset, code grader, judge prompt, and 3-run diff. [[eval-driven-hillclimbing|Eval-Driven Hill-Climbing]] covers improving prompts and skills with a held-out split, [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]] connects OTel traces to datasets, and [[web-search-and-retrieval-evals|Web Search and Retrieval Evals]] grades search tools end to end. For an ordered study sequence, follow the [[paths/agent-evals|Agent Evals Roadmap]].

[[self-tuning-agents|Self-Tuning Agents]] applies this feedback to agents that change their own setup. [[context-compaction-and-retrieval|Context Compaction and Retrieval]] covers planted-fact tests and quality-versus-source-count curves for long research runs.

## Sources
- [Automating eval design and hillclimbing with Claude](https://claude.dev/blog/automating-eval-design-and-hillclimbing/)
- [Inspect AI](https://inspect.aisi.org.uk/)
- [Stanford CS329Z: Engineering AI Agents](https://cs329z.stanford.edu/)
- [CS329Z syllabus and pass@k vs pass^k](https://x.com/Xudong07452910/status/2095668162624618959)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Evaluation concepts](https://docs.langchain.com/langsmith/evaluation-concepts)
- [Evals: how to know whether an AI system actually works](https://x.com/sermakarevich/status/2106453816757354947)
