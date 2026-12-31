---
title: Local Agent Governance
description: Policy engines, OS process sandboxes, and append-only audit logs that govern both cloud and local desktop agents deterministically.
tags: [security, ai-infra]
date: 2026-12-24
---

**Agent governance** is the code-enforced safety layer outside the model that decides what an agent may read, run, or change, and writes an uneditable record of every decision. Telling a model in a prompt "never delete production files" is only a suggestion—real governance lives in **policy engines** (programs that return allow, deny, or ask-a-human) and **OS sandboxes** (kernel rules that block file or network access).

**Concrete example.** Suppose a local coding agent wants to run `rm -rf ~/.ssh` or read `~/.aws/credentials`. Before the command executes, a policy engine checks the proposed tool and arguments, denies access to sensitive paths, and an OS sandbox (such as Linux Landlock/Bubblewrap or macOS Seatbelt) enforces that rule at the kernel level so even a buggy tool cannot bypass it.

[[agent-guardrails|Agent Guardrails]] covers input, output, and tool checks inside the loop. This page covers external policy engines, local desktop OS sandboxes, and audit design.

```mermaid
flowchart LR
  Call[Proposed tool call + args] --> PE[Policy engine: OPA / Cedar]
  PE -->|deny| Log[Append-only audit log]
  PE -->|ask| Gate[Human approval gate]
  PE -->|allow| OS[OS sandbox: Landlock / bwrap / Seatbelt]
  Gate -->|approved| OS
  OS --> Tool[Execute tool]
  Tool --> Log
```

## Decouple rules with a policy engine

Hard-coding `if` statements inside every tool quickly drifts across cloud and local runtimes. Extract authorization into a declarative policy engine that answers one question before each tool runs: "May `principal` run `action` on `resource` given `context`?"

- **Open Policy Agent (OPA):** evaluates declarative Rego policies over arbitrary JSON inputs, fitting Kubernetes, API gateways, and tool proxies ([OPA docs](https://www.openpolicyagent.org/docs/latest/)).
- **Cedar:** a typed authorization language designed for fast, deterministic `permit` and `forbid` decisions over entities, actions, and attributes, where explicit `forbid` always overrides `permit` ([Cedar docs](https://docs.cedarpolicy.com/)).

Evaluate policy right before execution, not only when a session starts. In multi-user threads, permissions can be reconfigured mid-thread, and a destructive tool call (deleting files, force-pushing, sending external messages) must still pass a deterministic gate and human confirmation check on its exact arguments ([Building Persistent Agents](https://www.langchain.com/blog/building-persistent-agents); [per-tool permission checks](https://x.com/coder_left/status/2038090895417901451)).

Keep the tool surface minimal: enable only the MCP servers needed for the current task, and restrict credentialed tools to verified servers ([loop permission configs](https://x.com/ArchiveExplorer/status/2071192832455430283)).

## Sandboxing local desktop agents

Cloud agents run in microVMs. Local desktop agents run on a developer's laptop, where a bad shell command can read `~/.ssh`, browser cookies, or cloud credentials. Use OS-level process sandboxes instead of relying on command-string regex filters:

| Mechanism | Platform | How it works | Key limitation |
|---|---|---|---|
| **Landlock** | Linux kernel LSM | Unprivileged process restricts its own future filesystem and TCP access | Does not filter UDP; requires `NO_NEW_PRIVS`; no PID namespace so `/proc` stays visible |
| **Bubblewrap (`bwrap`)** | Linux userspace | Builds an unprivileged user/mount/PID namespace view with explicit bind mounts | Cannot express "writable but not executable" on its own |
| **Seatbelt (`sandbox-exec`)** | macOS | Profile-based kernel sandbox restricting file paths, Mach services, and network | Apple marks `sandbox-exec` deprecated, though local CLI tools still rely on it |

Measured tests on Linux show Landlock and Bubblewrap solve different halves of the problem: combine Bubblewrap's mount and PID namespace isolation (hiding `/proc` and home dotfiles) with Landlock's fine-grained filesystem rules, or drop network namespaces completely when offline execution is enough ([Landlock vs Bubblewrap measurements](https://akhil.io/posts/landlock-vs-bubblewrap-what-i-measured/)).

## Append-only audit logs

Every permission decision and tool execution should emit an immutable audit record containing: timestamp, run id, user id, agent identity, policy version, tool name, canonicalized argument hash, decision (`allow`, `deny`, `approved_by`), and exit status ([agent infra security checklist](https://x.com/Jerry_fsy/status/2108912685220069739)).

Write audit logs outside the agent's writable workspace. Never log raw secrets or unredacted environment variables.

> [!important]
> Regex checks on shell strings are easy to bypass. Enforce boundaries with a declarative policy engine for tool calls and an OS sandbox (Bubblewrap + Landlock or Seatbelt) for local processes.

Related: [[agent-guardrails|Agent Guardrails]], [[agent-credential-brokering|Agent Credential Brokering]], [[sandbox-runtime-comparison|Sandbox Runtime Comparison]].

## Sources

- [Open Policy Agent documentation](https://www.openpolicyagent.org/docs/latest/)
- [Cedar Policy Language documentation](https://docs.cedarpolicy.com/)
- [Landlock vs bubblewrap: measured limitations](https://akhil.io/posts/landlock-vs-bubblewrap-what-i-measured/)
- [Building Persistent Agents (deterministic governance)](https://www.langchain.com/blog/building-persistent-agents)
- [Per-tool permission checks in CLI agents](https://x.com/coder_left/status/2038090895417901451)
- [Loop and harness permission configuration](https://x.com/ArchiveExplorer/status/2071192832455430283)
- [Agent infrastructure security and audit checklist](https://x.com/Jerry_fsy/status/2108912685220069739)
