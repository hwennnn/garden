---
title: Self-Tuning Agents
description: A runner agent does triggered jobs, and a background agent reads the run logs and rewrites the runner's triggers, skills and fixed-schema memory.
tags: [ai-infra]
date: 2026-10-31
---

A self-tuning agent setup has two agents: a **runner** that does the work when something triggers it, and a **background agent** that reviews how those runs went and changes the runner's setup. Think of it as a worker plus a manager who reads every past job report.

The example here keeps a product's docs up to date. In internal use, its docs pull requests went from 70% accepted to 90% after a rebuild around this design.

## Runner and background agent

Both are ordinary agent loops. Each has a sandbox, can clone repos, can read connected tools (issue tracker, chat, wiki), and shares one memory. That memory is a git-backed repo of memory files, and every run log is stored there as JSON.

```mermaid
flowchart LR
  Trigger[trigger: cron, merge, tracker event] --> Job[queued job]
  Job --> Runner[runner agent runs the skill]
  Runner --> PR[docs PR + review request]
  Runner --> Logs[run logs]
  Logs --> Background[background agent, daily]
  PR --> Background
  Background -->|edit| Setup[triggers, skills, memory]
  Setup --> Trigger
```

Each **trigger** (a cron schedule, a merge in a repo, a project marked done in the tracker) points to a [[agent-skills|skill]]. When it fires, a job is queued and a runner executes that skill. The usual output is a docs PR plus a note asking the right people to review it.

The background agent runs once a day per site. Its goal is to maximize merged docs PRs while keeping the accept rate above 80%. It can create, read, update and delete the runner's triggers, skills and memory. It decides what to change from past run logs, the connected tools, docs analytics, and which PRs got accepted.

For example, a trigger on code merges kept producing CLI docs PRs that got closed, because the CLI ships on a rolling release. The background agent removed CLI changes from that trigger's skill and added a monthly cron trigger for CLI release notes.

## Why fixed-schema memory?

Most memory is a set of JSON files with fixed fields, not free-form notes. A feature release, for instance, records its code PRs, stakeholders, planning docs, whether to commit directly, a start date for drafting, and the relevant channels and threads. Users, style guides, site settings and each connected tool get the same treatment. Only a few areas the team couldn't break down use free-form markdown.

| Free-form notes | Fixed-schema files |
|---|---|
| Agent must guess what future runs need | Fields say exactly what to fill |
| Can get underused, verbose, or lose facts over time | Upkeep is a small, well-scoped task |
| Hard to score | Offline evals: label the expected fields, measure how many the agent gets right |
| Developers can't tell what the agent knows | Developers can see what the agent has access to |

Deciding what to remember is hard for a model, because it needs a good sense of what another run will need. A schema turns that into "find all code PRs for this release", which a loop does well. [[State Context and Memory]] covers the wider split between state, context and memory.

## Shipping changes to a running setup

Each site's setup grows into a web of skills, tools and memory files, so even a small edit to a preset skill can break one. Instead of patching every site, the team writes a plain-text description of the breaking change and sends it as a prompt to each background agent. The agent audits its setup for regressions, keeps watching, and migrates its memory files to the new schema. The same channel announces new features: the agent decides whether this site would use it and who to tell.

## Run logs as a session tree

A session is an array of messages plus its outputs (PRs, chat notifications). Forking creates a new session that points at the latest message of the current one. Forks can fork again, so sessions form a tree, stored as nested folders. A leaf's full history comes from walking up to the root and joining each session on the way.

## The harness itself

The loop is built in-house on an SDK that loops model calls and exposes tools. Custom tools cover subagents, compaction, following up on other runs, forking, using skills, and running shell commands in the sandbox. On an offline docs eval it matched an open-source coding harness, which used 50% more tokens. [[agent-harness|Agent Harness]] covers the loop in general.

> [!important]
> Give the agent that tunes the setup a clear number to optimize (merged PRs with an accept-rate floor), and give it memory with a fixed shape it can fill and you can check.

For a human-gated three-agent loop (worker, separate checker with a truth map, and weekly improver with blind A/B skill tests), see [[self-improving-agent-loops|Self-Improving Agent Loops]].

## Sources

- [Harness and memory architecture behind self-updating docs](https://x.com/patrickrfos/status/2116194642417037766)
- [Rebuilt docs-agent harness](https://x.com/cdxker/status/2116210005594759195)
