---
title: Error Analysis
description: Read real traces by hand, name what went wrong, count it, and only then decide which failures deserve an automated check.
tags: [ai-infra]
date: 2026-11-02
---

**Error analysis** means reading your agent's real runs (**traces**—the full log of prompts, tool calls, and replies) by hand, writing down what went wrong, and counting the failure types *before* you build any automated metric. Experienced eval teams report spending 60–80% of development time on error analysis and evaluation, mostly looking at real data.

**Concrete example.** Before writing a single judge prompt, you read 50 failed support chats and discover that 22 failed because the agent invented order IDs, 15 failed because a date tool timed out, and 8 skipped a required confirmation step. Now you know the exact three checks to build.

The common mistake is to start at the end: pick a model judge and a vague "helpfulness" score. That number can read 95% while users complain.

```mermaid
flowchart LR
  Traces[read ~100 traces] --> Notes[pass/fail + one note each]
  Notes --> Group[group and count]
  Group --> Cut[drop what a prompt fix solves]
  Cut --> Checks[one pass/fail check per failure]
  Checks --> Set[add to the test set]
  Set --> Traces
```

## How to do it

1. Pull about 100 traces and open them somewhere with no friction: a notebook or a small viewer.
2. Mark each one pass or fail, with one note in your own words. If several things broke, note the first, since early mistakes cause later ones.
3. Do at least the first 30 by hand before you let a model suggest labels or groupings. Reading them yourself is what builds your sense of what good looks like.
4. Group your notes into failure types and count them.
5. Stop when the last 20 traces show no new failure type.

What comes out is concrete: "said the refund went through when the tool call failed", not "unhelpful". You also learn what good means by grading bad outputs. That shift in what you count as good is called **criteria drift**, and it's why you can't write the full rubric up front.

## Then delete most of it

Most failures don't need an eval. If a prompt change fixes it for good, fix it and move on. If a score wouldn't change a decision, like blocking a deploy, drop it. Hard rules are the exception: compliance and output format get a check from day one.

Write evaluators for errors you find, not errors you imagine.

## Pass or fail, not 1 to 5

Each check returns PASS or FAIL. Nobody agrees on what a 3 means, and a middle option gives the grader a place to hide. To track progress, use several binary checks: "4 of 5 expected facts present" says more than "4/5".

Use code for anything visible in the end state (was the booking written?). Use a model judge only for things that need reading, such as whether every claim came from a tool result ([[llm-judges|LLM Judges]]).

## Two kinds of test set

Sample cases in this priority order ([eval design](https://claude.dev/blog/automating-eval-design-and-hillclimbing/)): scrubbed production transcripts, bug reports and support tickets, 5–10 hand-written cases, and only then synthetic cases anchored in real examples. 20–50 tasks drawn from real failures is a good start.

| Set | Pass rate | Purpose |
|---|---|---|
| Capability | starts low | a hill to climb |
| Regression | near 100% | catch backsliding |

When a capability task passes reliably, move it to the regression set. One blended number hides both. Keep reading fresh traces too, or the set drifts away from what users actually send.

> [!important]
> Read the traces yourself. That reading builds the judgment every later check depends on.

Related: [[Evaluation]], [[eval-harness|Eval Harness]], [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]], [[LLM Observability]].

## Sources

- [Automating eval design and hillclimbing with Claude](https://claude.dev/blog/automating-eval-design-and-hillclimbing/)
- [Everything you need to know about agent evals](https://x.com/luhsnaa/status/2116919712156430385)
- [AI evals FAQ](https://hamel.dev/blog/posts/evals-faq/)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
