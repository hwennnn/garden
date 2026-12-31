---
title: Network-First Agent Sandboxing
description: Why filesystem-only sandboxes leak on developer machines, and how default-deny L4/L7 egress proxies, credential swapping, and behavioral profiles stop data exfiltration.
tags: [system-design, security]
date: 2026-12-31
---

**Network-first agent sandboxing** puts the main security wall on outbound network traffic instead of trying to block every sensitive file read on disk. Keep a filesystem sandbox so a bad command cannot wipe your home directory, but stop betting secret safety on read denial alone.

Picture a coding agent that reads a poisoned GitHub issue containing a [[prompt-injection|prompt injection]]. To turn that hijack into a real breach, the agent needs two steps: read a secret on disk (an SSH key, cloud token, or `.env` file), then ship those bytes off the machine. If the agent cannot phone home, a local read leak loses its payoff.

## Why filesystem-first sandboxing leaks

Trying to seal every sensitive byte on a developer machine is a losing battle. Coding agents need compilers, language servers, package managers, and `git`, which touch caches, temp directories, symlinks, local Unix sockets, and inherited environment variables across your home folder.

On macOS, Linux-shaped path allowlists leak even faster. macOS processes talk through **Mach IPC** (inter-process communication), **XPC** (Apple's structured RPC mechanism), LaunchServices, Keychain helpers, distributed notifications, and the system pasteboard. None of those look like plain files under `/Users`, so a path rule never sees them.

## Three egress layers

A network-first sandbox inspects and filters outbound traffic at three layers before any packet leaves the machine.

```mermaid
flowchart LR
  Agent[Agent process] --> L4[L4 allowlist and proxy DNS]
  L4 --> L7[L7 verbs, paths, DLP, classifier]
  L7 --> Cred[Credential swap proxy]
  Cred --> Net[Allowed upstream host]
```

- **Layer 1: Default-deny L4 with proxy-owned DNS.** Layer 4 (transport) blocks all outbound connections except explicit hostnames the job needs—model APIs, git hosts, package registries, and loopback dev servers. Resolving DNS inside the policy proxy stops raw-IP connections and DNS tunneling before a socket even connects.
- **Layer 2: L7 verb and path rules plus local classifiers.** Hostname allowlists fail on multi-tenant domains like `github.com` or `s3.amazonaws.com`, where a hijacked agent can post stolen tokens to a public Gist or an attacker-owned bucket on the same host. Layer 7 (application) rules separate reads (`GET`, `HEAD`) from writes (`POST`, `PUT`, `DELETE`), scope writes to specific paths (allow PR updates, block `/gists` or third-party repos), scan outbound bodies for key blocks and token prefixes (**DLP**, data loss prevention), and run a small local classifier on fetched pages to flag prompt injections before they enter context.
- **Layer 3: Credential swapping.** Never hand raw secrets to the agent runtime. Give the runtime a dummy placeholder token, and let the egress proxy swap in the real credential only when the outgoing request matches the exact allowed host and path (see [[agent-credential-brokering|Agent Credential Brokering]]). Even a full environment dump leaks only useless placeholders.

## Behavioral profiles instead of static YAML

Static allowlists break as soon as you switch repositories, tempting engineers to add wildcard rules or turn the sandbox off. A **behavioral profile** records each workspace's normal network baseline—hosts contacted, HTTP verbs, paths, and typical payload sizes—and pauses only anomalies for human approval:

- First connection to an unseen domain.
- A `POST` or `PUT` to a host previously touched only with `GET`.
- A sudden payload-size spike or high-entropy string right after reading untrusted input.

MCP servers and [[agent-skills|agent skills]] can also declare their expected hostnames at install time so approved extensions join the baseline automatically.

## Why traffic steering and PID-tree tracing are hard

Setting `HTTP_PROXY` and `HTTPS_PROXY` is only a hint: static binaries, custom DNS clients, and hijacked scripts ignore environment variables whenever they want. Forcing every packet through a local proxy without bypass requires OS-level primitives that are still uneven:

- **macOS:** Seatbelt (`sandbox-exec`) can drop non-localhost sockets, but Hardened Runtime blocks `DYLD_INSERT_LIBRARIES` interposing, macOS has no eBPF, and transparent steering requires a notarized `NETransparentProxyProvider` System Extension plus vetted Apple entitlements.
- **Linux:** Landlock checks TCP/UDP ports rather than hostnames or payloads, and hosted pods often disable unprivileged user namespaces; kernel eBPF works well in clusters.
- **Windows:** AppContainers only toggle coarse capabilities, while mandatory steering requires a signed kernel-mode Windows Filtering Platform (WFP) driver or a Hyper-V/WSL2 VM.

Tracing an agent's process tree (**PID tree**) breaks on every desktop OS because IPC hands work to long-lived host daemons running outside the caller's hierarchy: `launchd`, XPC, LaunchServices, and CoreSimulator on macOS; `systemd --user`, D-Bus activation, and host Unix sockets on Linux; COM/DCOM, WinRT brokers, and Task Scheduler on Windows.

## What works today

| Approach | Local desktop (macOS/Win) | Mandatory steering | L7 and payload inspection | Main catch |
|---|---|---|---|---|
| **nono.sh** | Yes (Seatbelt / Landlock) | No | Endpoint verb/path + cred swap | Binaries ignoring proxy env vars fail against blocked sockets; no payload DLP |
| **gVisor** | Linux only | Yes (`Netstack`) | No (needs off-host proxy) | Syscall overhead on heavy builds and git operations |
| **microVMs** | Linux KVM; heavier on macOS/Win | Yes (vNIC / `vsock`) | No (needs off-host proxy) | macOS lacks native KVM and caps macOS guests at two; still needs an external L7 proxy |
| **Cilium** | Linux clusters | Yes (eBPF CNI) | L4 native; L7 via Envoy | Delegates HTTP parsing to memory-unsafe C++ Envoy |

For how these runtimes isolate CPU, memory, and syscalls underneath, see [[sandbox-runtime-comparison|Sandbox Runtime Comparison]] and [[untrusted-code-sandbox|Untrusted Code Sandbox]].

> [!important]
> Use filesystem sandboxing to protect disk integrity against accidental `rm -rf` or dotfile corruption, and put secret protection on default-deny L4/L7 network egress plus proxy-side credential swapping.

## Sources

- [Everyone Is Sandboxing Agents Backwards (Eric Schoffstall / contra.io)](https://contra.io/blog/agent-sandboxing-network-first/)
- [Agent sandboxing musings (@contrahacks)](https://x.com/contrahacks/status/2135909406386860464)
- [Agent Sandboxing Architecture (@ConsciousRide)](https://x.com/ConsciousRide/status/2136489273990009109)
