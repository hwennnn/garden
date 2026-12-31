---
title: Switching to a Weaker Model
description: How to test an agent when you swap in a cheaper or open-weight model, and how to tell a model problem from a harness problem.
tags: [ai-infra, evals]
date: 2026-12-07
---

Swapping an agent's model for a cheaper or open-weight one changes the whole system. An agent is a model plus its [[agent-harness|harness]]: the tools, prompts, loop and limits. Evals test the two together ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). A drop in score after a swap might come from the model, from a harness built around the old model's habits, or from both.

## Strong model with a weak harness, or the reverse?

A harness can matter as much as the model. The SWE-agent paper gave a language model a custom interface for searching, viewing and editing files. With the same GPT-4 Turbo model, that interface scored 64% higher (relative) than a plain Linux shell. The authors say good interface design can improve an agent without changing the model's weights ([SWE-agent](https://arxiv.org/abs/2405.15793)).

The reverse also happens. The same paper reports that open models of the time (Llama 3 and DeepSeek Coder) did poorly in the agent setting. Llama 3's 8k context window was too small for the task ([SWE-agent](https://arxiv.org/abs/2405.15793)). The harness has to fit the model's limits. The paper is from 2024, so treat its model results as dated.

To separate the two effects, run a 2×2 grid, a standard factorial design.

| | Old harness | Tuned harness |
|---|---|---|
| **Old model** | Baseline | Does the harness change help alone? |
| **New model** | A drop-in swap | The real candidate |

The top-left cell is your baseline. The bottom-left cell is what a naive swap costs. The right column shows what tuning wins back.

```mermaid
flowchart TD
  F[Freeze tasks, graders, environment and limits] --> G[Run the 2x2 grid, several trials each]
  G --> C[Compare per task, not just the average]
  C --> T[Tune the harness for the new model]
  T --> G
  C --> S[Shadow or A/B test on live traffic]
  S --> R[Ramp up with a rollback]
```

## What tends to break

- **Tool-call format.** Open models need tool calling set up on the server. vLLM's quickstart for Llama 3.1 needs auto tool choice enabled, a tool-call parser, and a matching chat template ([vLLM tool calling](https://docs.vllm.ai/en/latest/features/tool_calling/)). A mismatch looks like the model "ignoring" its tools.
- **Tool-calling skill.** Screen candidates on the Berkeley Function Calling Leaderboard. It scores how accurately models call functions, covers multi-turn use, and marks models that call tools natively separately from those that need a prompt workaround ([BFCL](https://gorilla.cs.berkeley.edu/leaderboard.html)). A leaderboard only screens. Your own tasks decide.
- **Recovery from errors.** In SWE-agent's traces, an edit attempt eventually succeeded 90.5% of the time at the start, but only 57.2% after one failed edit in a row ([SWE-agent](https://arxiv.org/abs/2405.15793)). Clear error messages help.

## Benchmark it fairly

**Freeze everything but the change.** Same tasks, graders, tools, time limits and hardware. Anthropic found that resource limits alone moved one agentic coding benchmark by 6 percentage points with the same model and harness. It suggests being skeptical of gaps under 3 points unless the setup is documented and matched ([infrastructure noise](https://www.anthropic.com/engineering/infrastructure-noise)).

**Use your own tasks.** Public scores come from someone else's harness. Start with 20 to 50 tasks drawn from real failures ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). See [[testing-agents-and-harnesses|Testing Agents and Harnesses]].

**Compare per task.** An average can hide a regression. This function takes the trials for two models, reports the rate and pass^k, and lists tasks that went from always passing to never passing.

```python
def summarize(a, b):
    """a, b map task -> list of pass/fail trials (same tasks, same k)."""
    k = len(next(iter(a.values())))
    rate = lambda r: sum(sum(t) for t in r.values()) / (k * len(r))
    all_k = lambda r: sum(all(t) for t in r.values()) / len(r)
    broke = [t for t in a if all(a[t]) and not any(b[t])]
    fixed = [t for t in a if not any(a[t]) and all(b[t])]
    return {"rate": (rate(a), rate(b)), "pass^k": (all_k(a), all_k(b)),
            "broke": broke, "fixed": fixed}
```

Take four tasks with three trials each:

| Task | Strong model | Weak model |
|---|---|---|
| t1 | 3 of 3 | 3 of 3 |
| t2 | 3 of 3 | 0 of 3 |
| t3 | 2 of 3 | 3 of 3 |
| t4 | 0 of 3 | 1 of 3 |

The pass rate falls from 67% to 58%, and pass^3 stays at 50% for both. That looks flat, yet t2 broke completely. Start there. [[comparing-eval-scores|Comparing Eval Scores]] covers confidence intervals for small suites.

Track cost, turns and latency too. A cheaper model that needs twice the steps may save less than it seems. A fixed task bank gives baselines for all three ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)).

## Tune the harness, then re-run

Change one thing at a time and re-run the grid. SWE-agent's changes are a useful model: search results that summarize instead of dump, an edit command that lints its result, and a windowed file viewer ([SWE-agent](https://arxiv.org/abs/2405.15793)). [[structured-output|Structured Output]] can fix malformed tool arguments. Keep a held-out set, so you don't tune to the test.

## Test it live

An offline pass rate shows whether the model can do the work. Live traffic shows what users get. Anthropic lists production monitoring and A/B tests next to evals as ways to keep improving ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). Send a small share of traffic to the new model, or mirror it in the background and compare tool calls and cost ([[eval-harness|Eval Harness]]). Use the same outcome checks as offline, and keep a one-step rollback.

Teams with evals can adopt new models in days, while teams without them face weeks of testing ([Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)). You can also keep the strong model for the hard steps and give the cheap one the easy ones ([[mixed-model-agent-teams|Mixed-Model Agent Teams]]).

> [!important]
> Never judge a new model with the old harness alone. Test the model and the harness together, and find out which one is responsible.

## Sources
- [SWE-agent: agent-computer interfaces](https://arxiv.org/abs/2405.15793)
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Quantifying infrastructure noise in agentic coding evals](https://www.anthropic.com/engineering/infrastructure-noise)
- [Berkeley Function Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html)
- [vLLM tool calling](https://docs.vllm.ai/en/latest/features/tool_calling/)
