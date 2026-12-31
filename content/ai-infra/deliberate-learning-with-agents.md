---
title: Deliberate Learning with Agents
description: Turning daily coding-agent sessions into compounding technical understanding through structured recaps, rolling study guides, and active self-checks.
tags: [ai-infra]
date: 2026-12-24
---

**Deliberate learning with agents** is the habit of making a coding agent explain the mechanics, trade-offs, and verification behind the code it just wrote.

Suppose you ask a coding agent to add Redis rate limiting to your API. It edits four files, tests pass, and you merge the pull request. Two weeks later, rate limiting blocks paying users during a traffic spike—and you have no idea whether it used a fixed window, a sliding window, or a token bucket. Accepting diffs without understanding them builds speed today and blind spots tomorrow.

Saving short explanations and verified design choices after each task builds a **knowledge flywheel** (a feedback loop where every solved problem improves both your own judgment and the notes your agents read next time) ([Knowledge Flywheels](https://x.com/yisongyue/status/2085043769297277114)).

```mermaid
flowchart LR
  Task[Substantive engineering task] --> Agent[Agent implements & verifies]
  Agent --> Recap[Short recap: <300 words]
  Recap --> Check[Answer check-yourself question]
  Check --> Log[(Rolling study guide: concepts, vocab, questions)]
  Log -. better mental model .-> Task
```

## The post-task recap pattern

Add a short rule to your global agent instructions so that after every non-trivial task, the agent appends a structured recap under 300 words ([post-task learning prompt](https://x.com/zak_krevitt/status/2135534162799112526); [prompt template reply](https://x.com/zak_krevitt/status/2135534165445796189)):

```markdown
After every substantive task, end with a recap under 300 words:
1. What changed (files and behavior)
2. How it works step by step
3. Why this design (alternative rejected and trade-off)
4. Core concepts and new vocabulary
5. How we verified it works
6. One check-yourself question I must answer without looking
```

The 300-word cap prevents long essays you will skip. The **alternative rejected** line is the most useful part: it explains why this design won instead of merely narrating which files changed.

## Keep a rolling study guide

Let the agent append new entries to a local file such as `~/study-guide.md` with four sections: **Concepts**, **Vocabulary**, **Questions to practice**, and **Topics to research** ([post-task learning prompt](https://x.com/zak_krevitt/status/2135534162799112526)).

Once a week, ask the agent to quiz you from that file without showing the answers first. **Active recall** (pulling an answer from memory before checking notes) exposes gaps much faster than passively re-reading summaries.

## When to skip it

Skip recaps on mechanical chores like renaming variables or formatting files. Use them whenever you touch an unfamiliar subsystem—kernel sandboxes, GPU memory scheduling, distributed leases, or evaluation statistics—where losing the mental model makes production debugging painful.

> [!important]
> Fast output without understanding is technical debt in your own head. Make the agent name the trade-off, show how it verified the change, and ask one question you have to answer from memory.

Related: [[working-with-coding-agents|Working with Coding Agents]], [[reading-systems-papers|Reading Systems Papers]], [[paths/ml-and-ai-infra|ML and AI Infra Roadmap]].

## Sources

- [Turning daily agent work into deliberate learning](https://x.com/zak_krevitt/status/2135534162799112526)
- [Global-instructions recap prompt](https://x.com/zak_krevitt/status/2135534165445796189)
- [Knowledge Flywheels](https://x.com/yisongyue/status/2085043769297277114)
