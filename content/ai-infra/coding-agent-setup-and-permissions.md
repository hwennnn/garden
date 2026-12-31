---
title: Coding Agent Setup, Config, and Permissions
description: A beginner-friendly guide to structuring AGENTS.md as a router, adding helper scripts and ADRs, configuring concurrency limits, and replacing manual approval fatigue with mechanical guardrails.
tags: [ai-infra, coding-agents]
date: 2026-12-24
---

A **coding agent setup** is the small set of repo files, helper scripts, and safety rules that teach every new agent session how your project works and what it is not allowed to break. Getting this right matters because an agent starts every fresh thread with zero memory of your conventions, and clicking "Approve" on 200 shell commands a day turns you into a human bottleneck.

**Small concrete example:** Suppose a new agent joins your Python repo. Without setup files, it guesses how to run tests, invents a new folder layout, and asks permission before every `pytest` call. With a 30-line `AGENTS.md` router, a `./bin/test-fast` script, and a pre-tool safety hook, it finds the right doc in one search, runs tests hands-free, and is blocked automatically if it ever tries `git push --force`.

## 1. Treat `AGENTS.md` as a router, not a giant manual

`AGENTS.md` (or `CLAUDE.md` in Claude Code) is a plain Markdown file in your repository root that coding agents read automatically at the start of a session. Pasting 500 lines of rules into it wastes tokens on every turn and buries the facts that matter.

Instead, keep `AGENTS.md` short and use it as a **router** that points the agent to docs, skills, and scripts only when needed ([full agentic setup](https://x.com/jamonholmgren/status/2076001786700394610), [Cal Rueb workshop](https://x.com/KKaWSB/status/2044923528009642149)):

- **Greppable doc headers**: put a 5–7 line summary at the top of every subsystem doc so the agent can find the right file with one text search, and instruct it to update the doc when behavior changes.
- **Architecture Decision Records (`docs/adr/`)**: an **ADR** is a short note explaining *why* a core technical choice was made (for example, why you chose Postgres over SQLite). Agents can read code, but they cannot read unwritten history ([agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191)).
- **Helper scripts (`bin/`)**: wrap tricky multi-flag commands (such as running a cross-model review or a seeded test suite) in small scripts so the agent runs `./bin/agent-review` instead of guessing flags ([full agentic setup](https://x.com/jamonholmgren/status/2076001786700394610)).
- **Pre-commit auto-fixers**: enforce formatting and recurring bug rules with `--fix` linters in Git pre-commit hooks instead of writing prose reminders.

## 2. Permissions and mechanical guardrails

Clicking "Approve" on every command slows you down until you stop reading the prompts anyway. Running completely unrestricted on your personal laptop is also risky: one bad shell command can delete files or rewrite Git history.

Pair fast execution with three **mechanical guardrails** (rules enforced by code, not by hoping the model remembers):

| Layer | What it allows | What it blocks mechanically |
|---|---|---|
| Isolated workspace | Full edit + test execution inside a Git worktree or container | Cross-branch collisions and host file tampering |
| Pre-tool-call hook | Normal build, test, and commit commands | `rm -rf`, force-pushes, history rewrites, reading password managers or SSH keys |
| Least-privilege credentials | **Read-only** database role for checking real data | Any write, drop, or irreversible production change |

A **pre-tool-call hook** is a tiny script your agent harness runs *before* executing any shell command; if the command matches a blocked pattern, the hook rejects it immediately. Pairing that with a **read-only** production database user lets agents inspect real schemas and usage without any ability to corrupt data ([agentic engineering setup](https://x.com/DavidOndrej1/status/2094424967345496191)).

## 3. Worked setup example

You can copy this layout into any repository:

```text
repo/
├── AGENTS.md                 # Short router (< 60 lines)
├── docs/
│   ├── adr/0001-storage.md   # Why core decisions were made
│   └── payments.md           # 7-line greppable summary at top
├── bin/
│   ├── test-fast             # Deterministic unit + lint check
│   └── agent-review          # Runs second-family diff review
└── .agent/skills/            # On-demand multi-step workflows
```

A minimal `AGENTS.md` router:

```markdown
# Project Router
- Fast checks: run `./bin/test-fast` before every commit.
- Architecture decisions: read `docs/adr/` before changing interfaces.
- System docs: search the first 7 lines of `docs/*.md` for your area; update them when behavior changes.
- Subagents: spawn only when isolating noisy work; pass `fork_turns="none"` unless full history is needed.
- Reviews: run `./bin/agent-review` on non-trivial diffs (max 2 rounds).
```

And a local CLI harness `config.toml` snippet that caps context/compaction limits and bounds parallel subagent threads ([controlling context and subagent burn](https://x.com/PraveenPerera/status/2075636184357757276), [multi-agent config](https://x.com/pedronauck/status/2083594702620631231)):

```toml
model_context_window = 272000
model_auto_compact_token_limit = 233000

[features]
multi_agent = true

[agents]
enabled = true
max_concurrent_threads_per_session = 6
```

Save shell aliases for your most frequent launch flags, and turn any multi-step prompt you repeat more than twice into an on-demand skill (see [[agent-skills|Agent Skills]]).

> [!important]
> Move any rule you repeat twice out of chat prompts and into code: first a linter or test, then a pre-tool hook, and only then a short line in `AGENTS.md`.

Related: [[coding-agent-environments|Coding Agent Dev Environments]], [[coding-agent-workflows|Coding Agent Workflows]], [[agent-skills|Agent Skills]], [[engineering-practice/agent-friendly-codebase|Agent-Friendly Codebase]].

## Sources

- [Full agentic coding setup (AGENTS.md router, 7-line doc headers, bin/ scripts)](https://x.com/jamonholmgren/status/2076001786700394610)
- [Agentic Engineering Setup (ADRs, pre-tool guardrails, push lock, read-only prod DB)](https://x.com/DavidOndrej1/status/2094424967345496191)
- [Cal Rueb's Claude Code workshop (CLAUDE.md, plan mode, TDD)](https://x.com/KKaWSB/status/2044923528009642149)
- [Controlling context limits and subagent token burn](https://x.com/PraveenPerera/status/2075636184357757276)
- [Multi-agent concurrency config in config.toml](https://x.com/pedronauck/status/2083594702620631231)
