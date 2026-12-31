---
title: Agent Infrastructure and Harnesses
description: End-to-end architecture for running models in bounded tool loops, from a single-process loop to multi-tenant cloud runtimes.
tags: [ai-infra, hub]
date: 2026-12-24
---

An **agent harness** is the code around a language model that runs its tool loop, checks permissions, manages context, and saves state. On its own, a large language model (LLM) only reads text and writes text—it cannot read files, run tests, or call APIs. The harness turns the model's text requests into real actions and stops the loop if anything goes wrong ([What is a harness?](https://x.com/theo/status/2113424203345265053), [video walkthrough](https://x.com/theo/status/2117213872348348429)).

Picture asking a coding agent to fix a failing test. The model replies with a structured **tool call** (a JSON request naming a function and its arguments) asking to run `pytest`. Your harness checks whether `pytest` is allowed, runs it, hands the failure output back to the model, and stops once the test passes or a step limit is reached.

```mermaid
flowchart TD
  Client[Client or Trigger] --> API[Run API & Queue]
  API --> Orch[Thin Orchestrator / Router]
  Orch --> Harness[Harness Loop]
  Harness --> Prefix[Static + Dynamic Context]
  Prefix --> Model[LLM API]
  Model -->|tool call| Pipe[6-Stage Tool Pipeline]
  Pipe --> Sandbox[Isolated Sandbox / MCP]
  Sandbox -->|observation| Harness
  Harness --> State[(Durable State & Trace Log)]
```

## 1. Harness vs interface vs runtime

New builders often mix up the app on screen with the harness underneath. A terminal window or web chat is the **interface** built for a human. The **harness** is the loop and tool protocol built for the model ([What is a harness?](https://x.com/theo/status/2113424203345265053)). The same harness can power a CLI, a desktop app, or a background server worker.

In a code repository, separate the static floor from the dynamic loop. Seven pieces form the floor: project instructions, permission settings, lifecycle hooks (scripts that run before or after a tool call), subagent definitions, skills, MCP server config, and persistent state files ([Loop and harness engineering](https://x.com/ArchiveExplorer/status/2071192832455430283)). The loop rides on top: goal, action, check, memory write, and continue-or-stop.

Naming the layer makes debugging faster. You stop rewriting prompts when the real bug is a missing file permission or hook.

Start with [[agent-harness|Agent Harness]] for the core tool contract, then build [[minimal-coding-agent|Build a Minimal Coding Agent]] from scratch. Writing one small loop yourself removes the black-box mystery ([building a harness from scratch](https://x.com/ScarletKc/status/2109213191154827482), [Learn Harness Engineering](https://walkinglabs.github.io/learn-harness-engineering/en/), [course review](https://x.com/Layla_KCEX/status/2090058964734288024)).

## 2. Minimal vs maximal harnesses

More scaffolding does not always produce better results. A **maximal harness** injects dozens of tools, long rule lists, and environment reminders on every turn. A **minimal harness** keeps the prompt to ~170 lines and four default tools (`read`, `bash`, `edit`, `write`), letting the model inspect the workspace on demand.

In Databricks evals on real repository tasks, a minimal harness beat fuller setups because strong models fetch what they need when tool output stays lean ([minimal harness evals](https://x.com/QuantumTransf/status/2079783846376354251)).

| Dimension | Minimal harness | Maximal harness |
|---|---|---|
| Default tools | 4–7 primitives (`read`, `bash`, `edit`, `write`) | Dozens of specialized tools and MCP servers |
| System prompt | Short role + tool list (~170 lines) | Detailed policies, reminders, injected state |
| Context recovery | Model queries filesystem on demand | Harness pre-loads docs and status each turn |
| Main risk | Extra tool turns on unfamiliar repos | Context bloat and conflicting rules |

Watch for **model-harness coupling**. Models trained heavily against one native harness sometimes invent that harness's parameter names (such as `requireUnique` or `oldText2`) when placed inside a different edit tool ([Pi dev notes on harnesses](https://x.com/MaxForAI/status/2091056022551187579)). Always test the model and harness together. See [[switching-agent-models|Switching to a Weaker Model]] for fair benchmarking and [[harness-adapters|Harness Adapters]] for wrapping multiple harnesses behind one event stream.

## 3. The tool pipeline, MCP, and permissions

Production loops do not run a tool call directly. Every call passes through a six-stage pipeline—render, permission check, pre-hook, file checkpoint, execute, and post-hook—detailed in [[agent-harness|Agent Harness]] ([building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)). Writing intent before execution and the result after lets a crashed process recover cleanly ([Pi dev notes](https://x.com/MaxForAI/status/2091056022551187579)).

**MCP (Model Context Protocol)** is an open standard for plugging external tools—like GitHub, Slack, or Google Drive—into an agent. Loading every tool definition upfront from dozens of MCP servers can burn hundreds of thousands of tokens before the user's question even starts.

Two patterns keep tool access lean and safe:
- **Code execution with MCP**: expose tools as importable code on a filesystem or behind a `search_tools` lookup, so the model loads only the definitions it needs and filters large payloads (like a 10,000-row sheet) in code before returning five summary rows ([Code execution with MCP](https://www.anthropic.com/engineering/code-execution-with-mcp)).
- **Transport and policy enforcement**: authorize MCP clients with scoped OAuth tokens (short-lived access grants limited to specific actions) ([MCP Authorization](https://modelcontextprotocol.io/specification/2025-03-26/basic/authorization)), and enforce `allow`/`ask`/`deny` permission policies in runtime code outside the prompt ([Claude permission policies](https://platform.claude.com/docs/en/managed-agents/permission-policies)).

Read [[tool-publishing|Tool Publishing]], [[agent-guardrails|Agent Guardrails]], and [[prompt-injection|Prompt Injection]] for exact schema and permission checks.

## 4. Control planes and multi-agent routing

One all-knowing agent gets worse as you pile on unrelated domain rules. Knowledge from one subsystem leaks into another and causes hallucinations. Meta's engineering team fixed this with a **thin orchestrator**: ~1,300 lines of **deterministic** (plain, predictable) routing code with zero domain reasoning that dispatches 20+ workflows to 14 isolated specialist agents ([Thin Orchestrator](https://engineering.fb.com/2026/10/19/ml-applications/thin-orchestrator-ai-agent-architecture/), [summary](https://x.com/shao__meng/status/2112371729276563825)).

For open-ended tasks, pair a long-lived **router** that talks to users with isolated **worker** sessions that run tasks in parallel ([Exploring super-agent design](https://x.com/omarsar0/status/2116942815150157871)), or pair a stronger planner/critic model with a faster executor model across a dependency graph ([loop and graph engineering](https://x.com/Av1dlive/status/2081038071701946825)). See [[router-worker-agents|Router and Worker Agents]], [[dynamic-workflows|Dynamic Agent Workflows]], and [[mixed-model-agent-teams|Mixed-Model Agent Teams]].

## 5. Managed cloud runtimes, durability, and budgets

Running agents for many users turns the loop into a distributed systems problem. A **sandbox** is an isolated container or virtual machine where untrusted code runs safely. Ramp's managed platform **Laminar** highlights four production choices: **sandbox-as-a-tool** (keep session state in Postgres and S3, separate from short-lived sandboxes), boring durable infrastructure (Postgres, Temporal, S3), **non-blocking async by default** (users can queue or steer messages mid-turn), and disposable stateless workers ([Building Laminar](https://builders.ramp.com/post/building-laminar), [announcement](https://x.com/kir_lev/status/2112632058837344749)).

LangChain's persistent-agent architecture uses the same split between harness (compaction, filesystem offloading, skills, scoped memory) and runtime (schedules, priority queues, approval parking, traces, and external kill switches) ([Building Persistent Agents](https://www.langchain.com/blog/building-persistent-agents), [post](https://x.com/LangChain/status/2130360468778999901)). For long tasks, require three outputs upfront: a result you can open, evidence you can inspect, and saved progress to resume tomorrow ([reusable harness setup](https://x.com/hayatomaruu/status/2113719510985269442)).

Continue through [[agent-run-api|Agent Run API]], [[multi-tenant-agent-runtime|Multi-tenant Agent Runtime]], [[durable-runs|Durable Runs]], [[long-running-harness|Long-Running Agent Harness]], [[persistent-agents|Persistent Agents]], [[agent-budgets|Agent Budgets]], [[usage-metering|Usage Metering]], and [[agent-infrastructure-gotchas|Agent Infrastructure Gotchas]]. For evolutionary and self-improving harness optimization, read Lilian Weng's overview ([Harness Engineering for Self-Improvement](https://lilianweng.github.io/posts/2026-07-04-harness/), [summary](https://x.com/micahomnd/status/2084286415404458414)) alongside [[self-tuning-agents|Self-Tuning Agents]] and [[self-improving-agent-loops|Self-Improving Agent Loops]].

## Worked example: bounded harness loop

This Python loop implements four core mechanics: a fixed tool registry, a permission policy, a pre-edit checkpoint, and a reserve-then-settle cost budget (holding worst-case cost upfront, then refunding the difference).

```python
def run_harness(goal, model_fn, tools, policies, files, balance, max_steps=10):
    history, log, checkpoints = [{"role": "user", "content": goal}], [], []
    for step in range(max_steps):
        reserve = 5  # worst-case step cost in cents
        if balance < reserve:
            return {"status": "budget_exhausted", "balance": balance, "log": log}
        balance -= reserve
        reply = model_fn(history)
        balance += reserve - reply["actual_cents"]
        if not reply.get("tool"):
            return {"status": "done", "answer": reply["text"], "balance": balance, "log": log}
        name, args = reply["tool"], reply["args"]
        if name not in tools or policies.get(name) == "deny":
            obs = f"blocked: {name}"
        else:
            if policies.get(name) == "checkpoint":
                checkpoints.append(dict(files))
            log.append({"step": step, "intent": name, "args": args})
            obs = tools[name](files, **args)
            log[-1]["result"] = obs
        history.append({"role": "tool", "name": name, "content": str(obs)})
    return {"status": "max_steps", "balance": balance, "log": log}
```

Trace one run with `balance=12`: step 0 reserves 5¢, calls `edit_file` (policy `checkpoint` snapshots `files`, logs intent, writes the file, logs the result), and settles actual 3¢ (balance becomes 9¢). Step 1 reserves 5¢, returns a final answer costing 2¢ (balance becomes 7¢), and exits `done`. If `balance` starts at 4¢, the loop stops before calling the model.

> [!important]
> Put permissions, checkpoints, budgets, and stop limits in runtime code outside the prompt. Models propose actions; the harness decides what actually runs.

Related: [[context-management|Context Management]], [[paths/agent-infra-roadmap|Agent Infrastructure and Harnesses Roadmap]], [[llm-observability|LLM Observability]].

## Sources

- [What is a harness?](https://x.com/theo/status/2113424203345265053)
- [Video on harnesses](https://x.com/theo/status/2117213872348348429)
- [Building Persistent Agents (LangChain)](https://www.langchain.com/blog/building-persistent-agents)
- [LangChain persistent agents post](https://x.com/LangChain/status/2130360468778999901)
- [Building Laminar (Ramp Builders Blog)](https://builders.ramp.com/post/building-laminar)
- [Ramp Laminar announcement](https://x.com/kir_lev/status/2112632058837344749)
- [Harness Engineering for Self-Improvement (Lilian Weng)](https://lilianweng.github.io/posts/2026-07-04-harness/)
- [Lilian Weng harness post overview](https://x.com/micahomnd/status/2084286415404458414)
- [Thin Orchestrator AI Agent Architecture (Meta Engineering)](https://engineering.fb.com/2026/10/19/ml-applications/thin-orchestrator-ai-agent-architecture/)
- [Thin Orchestrator summary](https://x.com/shao__meng/status/2112371729276563825)
- [Exploring Super-agent Design](https://x.com/omarsar0/status/2116942815150157871)
- [Code execution with MCP (Anthropic)](https://www.anthropic.com/engineering/code-execution-with-mcp)
- [MCP Authorization specification](https://modelcontextprotocol.io/specification/2025-03-26/basic/authorization)
- [Permission policies (Claude Platform Docs)](https://platform.claude.com/docs/en/managed-agents/permission-policies)
- [Minimal harness evals (Databricks / Pi)](https://x.com/QuantumTransf/status/2079783846376354251)
- [Pi dev notes on long-running harnesses](https://x.com/MaxForAI/status/2091056022551187579)
- [Loop and harness engineering: 7 files, 5 steps](https://x.com/ArchiveExplorer/status/2071192832455430283)
- [Building a coding CLI from scratch](https://x.com/coder_left/status/2038090895417901451)
- [Building a harness from scratch](https://x.com/ScarletKc/status/2109213191154827482)
- [Reusable harness engineering setup](https://x.com/hayatomaruu/status/2113719510985269442)
- [Learn Harness Engineering](https://walkinglabs.github.io/learn-harness-engineering/en/)
- [Learn Harness Engineering course review](https://x.com/Layla_KCEX/status/2090058964734288024)
- [Loop and graph engineering](https://x.com/Av1dlive/status/2081038071701946825)