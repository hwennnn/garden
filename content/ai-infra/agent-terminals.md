---
title: Terminals for Coding Agents
description: A terminal runtime that keeps agent sessions alive after the window closes, lets one agent start and message another, and shows which agents need you.
tags: [ai-infra]
date: 2026-11-03
---

A **terminal for coding agents** runs CLI agents such as Claude Code, Codex and OpenCode in terminals that outlive the window you watch them in. It adds no model and no [[agent-harness|harness]]. It manages processes, status and messages between agents. Herdr is one open-source example under the Apache 2.0 license ([herdr-core](https://github.com/herdrdev/herdr-core), [herdr-app](https://github.com/herdrdev/herdr-app)).

The problem it solves: with several agents at once, you open many terminals, switch windows to check progress, and copy one agent's result into another by hand ([source](https://x.com/meow2149/status/2117163960646684707)).

## Core and window are separate

The design splits the program that runs terminals from the program that draws them.

```mermaid
flowchart LR
  App[desktop window] --> Core[core runtime]
  CLI[hc command] --> Core
  Agent[an agent] --> CLI
  Core --> T1[terminal: Claude Code]
  Core --> T2[terminal: Codex]
  Core --> T3[terminal: tests]
  Core -.SSH.-> Remote[core on another machine]
```

- **Closing the window leaves terminals running.** Closing a pane or tab ends its terminals.
- **A reboot or core crash ends running programs.** Kept panes come back as fresh shells in their last folders. Recovery never reruns the task.
- **Remote machines run their own core.** Work there keeps going when your laptop sleeps, as long as that machine and its core stay up.

## Agents run agents

The core's CLI, `hc`, lets one agent start another, send it work, read its output and wait for it. A **template** gives an agent a command and a role, for example a read-only reviewer. So Claude Code can start Codex to review its change and get the result back in its own terminal ([herdr-core](https://github.com/herdrdev/herdr-core), [source](https://x.com/meow2149/status/2117163960646684707)).

This is process control and message passing. The two models don't share context. Other tools that let one harness start subagents in another include T3 Code, Orca and Superset ([source](https://x.com/theo/status/2113424203345265053)).

## Who needs you

A sidebar lists every agent, including workers another agent started, with one of four states: **Working**, **Blocked** (waiting for you), **Done** and **Idle** ([herdr-app](https://github.com/herdrdev/herdr-app)). Agents report status through an open terminal protocol (OSC 7501) instead of edited hooks, so only agents that support it show an accurate state ([source](https://x.com/meow2149/status/2117163960646684707)).

## An app your agent can change

Every layout, key file and **mod** (a small JavaScript program that draws panels, menus and dialogs) is a file an agent can edit. A broken edit keeps the last good version ([herdr-app](https://github.com/herdrdev/herdr-app)).

The desktop app draws its window with GPUI, the UI framework from the Zed editor, while orchestration lives in the separate core. The look you get on first launch is just one shipped layout. Others ship beside it (Herdr, Terminals and Herdr 98), and you can copy any layout or mod and reshape it ([herdr-app](https://github.com/herdrdev/herdr-app), [source](https://x.com/JinJieBeWater/status/2117672596502401439)). One community mod ports parts of T3 Code's interface into the app ([source](https://x.com/JinJieBeWater/status/2116870002540503312)).

> [!warning] Gotcha: mods are trusted code
> **Symptom**: a third-party mod can do anything the app can.
>
> **Cause**: custom JavaScript mods run without a separate sandbox.
>
> **Fix**: read a mod before installing it. Also plan parallel edits yourself with git worktrees, since the tool does not stop two agents editing the same files.
>
> Source: [post](https://x.com/meow2149/status/2117163960646684707)

Related: [[coding-agent-environments|Coding Agent Dev Environments]], [[always-on-agents|Always-On Agents]], [[router-worker-agents|Router and Worker Agents]], [[working-with-coding-agents|Working with Coding Agents]].

## Sources

- [herdr-core repository](https://github.com/herdrdev/herdr-core)
- [herdr-app repository](https://github.com/herdrdev/herdr-app)
- [An introduction to Herdr (Chinese)](https://x.com/meow2149/status/2117163960646684707)
- [What is a harness?](https://x.com/theo/status/2113424203345265053)
- [A T3 Code mod for the Herdr app](https://x.com/JinJieBeWater/status/2116870002540503312)
- [The Herdr app is a layout engine, not a fixed UI](https://x.com/JinJieBeWater/status/2117672596502401439)
