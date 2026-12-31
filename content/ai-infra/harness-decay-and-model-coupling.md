---
title: Harness Decay and Model Coupling
description: Why old agent instructions and skills degrade newer models, how periodic ablation and session drift audits clean up harness rot, and why post-training couples models to their native tool schemas.
tags: [ai-infra]
date: 2026-12-31
---

**Harness decay** (or harness rot) happens when rules, skills, and MCP servers written to work around an older model's weaknesses stay in your setup after newer models no longer need them. **Model-harness coupling** is the opposite force: modern coding models are post-trained so heavily against their own native prompts and tool schemas that moving the same model into a different wrapper can swing benchmark scores by dozens of points.

If you upgrade to a stronger model and your results barely improve—or the model starts inventing tool parameters that do not exist—one of these two forces is usually why.

## How harness decay builds up

Every time an agent makes a mistake, the reflex is to add another line to `AGENTS.md`, install another [[agent-skills|skill]], or enable another MCP server. Over a few months, that pile hurts you in three ways:

- **Context budget exhaustion.** Harnesses cap how many skill descriptions fit up front—for example, Codex caps its initial skills list at 2% of context (or 8,000 characters when window size is unknown), trimming descriptions and then silently dropping skills past the cap. One audit of a real local setup found 154 `SKILL.md` files, 43 symlinks, 34 duplicate-content groups, and 21 enabled plugins competing for that slot.
- **Conflicting or obsolete guardrails.** Rules written six months ago to force an older model to run tests or avoid a specific mistake now over-constrain a stronger model or push it into redundant loops.
- **Drift between declared skills and real work.** A skill describes how you *thought* you wanted to work; your past sessions show how you *actually* work—including steps you skip every time and manual edits you keep adding.

## Cleaning out rot: ablation and session audits

Treat harness rules like production code: keep only what earns its place under measurement.

```mermaid
flowchart LR
  Inv[Inventory skills, MCPs, rules] --> Drift[Compare skills against past sessions]
  Drift --> Ablate[Ablate one rule or skill at a time]
  Ablate --> Measure{Does quality drop?}
  Measure -->|yes| Keep[Keep and tighten]
  Measure -->|no| Delete[Delete or archive]
```

1. **Run a read-only skill inventory.** Deduplicate identical `SKILL.md` files, resolve symlinks, and list every enabled plugin and MCP server before changing anything.
2. **Audit skills against past sessions.** Point an agent at your surviving skills and recent session transcripts to surface steps you always skip, manual steps you always add, and overlapping skills that quietly do the same job.
3. **Ablate on new model releases.** An **ablation** removes one component at a time and re-runs representative tasks. If deleting an old instruction, skill, or MCP server does not hurt task pass rate, delete it.

## Why model-harness coupling happens

Benchmarks increasingly measure a `(model, harness)` pair rather than a model alone. On Terminal-Bench 2.1, DeepSeek V4 Pro scored **87.9** inside the official DeepSeek Harness but **54.68** inside a third-party wrapper (Terminus 2)—a 33-point gap on the exact same model weights.

Even inside the official DeepSeek Harness, presets varied from **91** (`standard`) to **96–99** (`minimal`, 2 tools). The clinching experiment: start a session with the native 2-tool minimal system prompt for just the *first* turn, then restore the full 25-tool set from turn two onward. The score stayed at **98–99**. What the model sees on turn one anchors its behavior far more than the tools available later.

The same coupling shows up in third-party harnesses running Claude: newer Claude models sometimes emit Claude Code-specific edit parameters (`requireUnique`, `matchCase`, `oldText2`) even when the host harness's tool schema clearly omits them, because post-training baked the native tool shape into the weights.

## What stays in the harness as models improve

As Lilian Weng notes in her writing on harness engineering for self-improvement, stronger models gradually absorb fragile prompt heuristics into their weights, which lets harnesses get simpler—not disappear. Even when core models internalize planning and tool loops, three jobs stay outside the weights: specifying goals and acceptance criteria, storing durable state on disk (see [[context-compaction-and-retrieval|Context Compaction and Retrieval]]), and running deterministic checks (see [[judgment-to-determinism|Judgment to Determinism]]).

> [!important]
> Treat a model upgrade as a trigger to ablate old skills, MCPs, and `AGENTS.md` rules—and remember that a model's benchmark score without its harness is a number without units.

## Sources

- [Harness Engineering for Self-Improvement (Lilian Weng)](https://lilianweng.github.io/posts/2026-07-04-harness/)
- [Cleaning out harness rot by ablating old skills, MCPs, and AGENTS.md (@PatrickToulme)](https://x.com/PatrickToulme/status/2137622937284833301)
- [Skill inventory cleanup and Codex context cap (@Voxyz_ai)](https://x.com/Voxyz_ai/status/2080665575580119317)
- [Auditing kept skills against past coding sessions (@Voxyz_ai)](https://x.com/Voxyz_ai/status/2080731236029600077)
- [pi-dsh-optimizer: 33-point benchmark swing and first-turn anchoring (pi.dev)](https://pi.dev/packages/pi-dsh-optimizer)
- [Pi dev notes on model-harness coupling and transactional runs (@MaxForAI)](https://x.com/MaxForAI/status/2091056022551187579)
