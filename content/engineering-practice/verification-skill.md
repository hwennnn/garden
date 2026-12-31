---
title: Verification Skill
description: A short, repo-specific instruction file that tells a coding agent how to launch the real app, drive a feature like a user, keep proof and maintain the feature map.
tags: [engineering-practice]
date: 2026-12-24
---

A **verification skill** is a small markdown instruction file kept inside a repository that tells a coding agent how to start your real app, click or call a feature the way a user would, and save proof (such as a screenshot or API response). For example, after fixing a login bug, the agent boots the local server, submits the login form, and attaches the successful redirect log instead of merely claiming "it should work." With it, an agent brings back proof that a change works instead of a guess. It is written for the next agent, who will read it cold in the middle of a task.

It pairs with a short `AGENTS.md` in each repo for conventions. The verification skill covers one thing: proving behavior ([[verification|Verification]]).

```mermaid
flowchart LR
  Launch[launch] --> Doctor[doctor]
  Doctor --> Drive[drive a feature]
  Drive --> Evidence[save evidence]
  Evidence --> Cleanup[clean up]
  Cleanup -. keep .-> Proof[(evidence survives)]
```

## Inspect the repo first

Before writing the skill, inspect five facts directly from the codebase:

- **Surface:** what a user touches (web UI, CLI/TUI, API, desktop app or library).
- **Run:** the documented local start command, ports, environment variables, migrations and seed data.
- **Drive:** existing harnesses first (Playwright, expect scripts, PTY helpers, HTTP endpoints), then generic recipes like CDP or tmux.
- **Observe:** screenshots, terminal transcripts, response bodies, logs, exit codes and database state.
- **Isolate:** whether two instances can run side by side on separate ports and data directories. If not, say so plainly.

## What goes in it

- **Launch.** The exact start command from an empty data directory, including migrations and seed data, and how to tell it is usable (not just listening on a port).
- **Doctor.** One read-only check: is the process up, is it the right build, is the port ours, is auth valid? Run it first whenever anything looks off.
- **Drive.** Real selectors and commands from this repo. Prefer stable handles like ARIA labels, data attributes and route paths over coordinates.
- **Evidence.** Use the real user path, not test-only endpoints. Capture both the action and the resulting state, plus side effects like rows written or files saved. Never trust a `--dry-run` flag by name; observe what it touches.
- **Cleanup.** Kill only the PIDs you started, never by process name. Remove scratch state while keeping evidence intact.
- **Helpers.** Any bundled script must be executable with its exact invocation shown in the skill body.

Add a **feature map**: one file per user-facing feature (start with the top 3 to 5) stating sub-features, how a user reaches it, how to drive it with the harness, and known gotchas.

## Worked example: minimal verification loop

```bash
#!/usr/bin/env bash
set -euo pipefail
mkdir -p /tmp/verify-proof /tmp/verify-data
DATA_DIR=/tmp/verify-data PORT=4109 npm run dev > /tmp/verify-proof/server.log 2>&1 &
PID=$!
trap 'kill "$PID" 2>/dev/null || true; rm -rf /tmp/verify-data' EXIT

until curl -sf http://localhost:4109/health | grep -q '"ready":true'; do sleep 0.2; done
curl -sf -X POST http://localhost:4109/notes -H 'content-type: application/json' \
  -d '{"title":"proof"}' > /tmp/verify-proof/create.json
curl -sf http://localhost:4109/notes | grep -q '"title":"proof"'
test -s /tmp/verify-proof/create.json && echo "PASS: proof saved"
```

Notice the teardown deletes `/tmp/verify-data` and kills only `$PID`, while `/tmp/verify-proof/create.json` survives.

## Prove and maintain the skill

Before trusting a new skill, run it end to end once and confirm the evidence file still exists after cleanup. A verification skill nobody has run is unfinished.

Feature maps rot as soon as the app changes, so run a periodic maintenance pass: check every feature file against source in parallel, then drive every feature live while holding three invariants: (1) run `doctor` before driving and after any failure, (2) verify evidence survives cleanup, and (3) leave zero stray processes. Triage each mismatch into **doc drift** (update the map), **harness gap** (fix the script and re-drive live), or **product regression** (report it; never edit product code to hide drift).

> [!important]
> If a journey fails because seed data lacks a precondition, record the failure and fix the seed. Never weaken the journey to make it pass.

Related: [[verification|Verification]], [[agent-engineering-principles|Agent Engineering Principles]], [[agent-skills|Agent Skills]], [[agent-friendly-codebase|Agent-Friendly Codebase]].

## Sources

- [Five steps: AGENTS.md and a verification skill](https://x.com/kloss_xyz/status/2116801916172914906)
- [create-verification-skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md)
- [maintain-verification-skill (pstack)](https://github.com/cursor/plugins/blob/main/pstack/skills/maintain-verification-skill/SKILL.md)
