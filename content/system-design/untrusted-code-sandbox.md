---
title: Untrusted Code Sandbox
description: Running hostile multi-tenant code in fresh microVMs with no network or secrets, hard quotas, quarantined artifacts, and verified teardown.
tags: [system-design, security]
date: 2026-10-26
---

An **untrusted code sandbox** runs code that may be malicious, such as user uploads or code an AI agent wrote. The rule: the job can read only its own input and write only its own output, and nothing it touched survives cleanup.

Two ideas shape the design:

- **Control plane vs execution plane.** The control plane logs users in, schedules jobs, and stores policy. The execution plane runs the untrusted code. Keeping them apart limits what an escape can reach.
- **MicroVM vs container.** A microVM is a small virtual machine with its own guest kernel. It starts slower than a container, but a container shares the host's kernel, which is a weaker wall against hostile code.

## Lifecycle of a job

```mermaid
flowchart LR
  A[authorize and record] --> B[admit by quota]
  B --> C[boot fresh microVM]
  C --> D[run with limits]
  D --> E[collect logs and artifacts]
  E --> F[destroy and verify]
  F --> G[commit final status]
```

1. **Authorize.** Check the source snapshot, pin image tags to digests, and save the job before queueing it. Policy, not the caller, sets limits, mounts, and network rules.
2. **Admit.** Check per-tenant and global quotas, then boot a fresh microVM from a signed, read-only image. The code runs as a non-root user.
3. **Mount.** Attach the checksummed input read-only. No metadata endpoint, host path, control-plane token, or secret is reachable.
4. **Run.** Enforce limits on time, memory, processes, disk, and output. Block the network, or force it through a filtering proxy.
5. **Collect.** Stream logs through a bounded buffer and cut them off with a marker when full. Quarantine artifacts and check their size, paths, symlinks, file type, and checksum.
6. **Tear down.** Destroy the VM and its disk, revoke its identity, confirm the instance is gone, and only then mark the job finished.

Return typed reasons like `timeout`, `memory_limit`, `policy_violation`, and `infrastructure_error`, so users can tell their own failures from platform failures.

For warm pool sizing math, CoW repo snapshots, and idle hibernation, see [[sandbox-snapshots-and-warm-pools|Sandbox Filesystem Snapshots and Warm Pools]].

## Capacity

Reserve each job's full quota when you admit it. Don't assume jobs use less.

For example, 100 concurrent jobs at 2 CPUs and 4 GiB each need 200 CPUs and 400 GiB, before any overhead.

## Threats and controls

| Threat | Control |
|---|---|
| Fork bomb or log flood | Process, memory, disk, time, and output quotas |
| Secret theft or data leaks | No secrets in the VM; network blocked |
| A retry runs the job twice | Idempotency key, compare-and-set on job state, attempt lease |
| A VM is left running | A separate reconciler destroys VMs with no lease |
| An artifact attacks whoever opens it | Quarantine; never serve executables |

**Warm pools** (VMs booted ahead of time) cut start-up time but risk leaking data between jobs. Use each VM once, give it a fresh disk and identity, and test cleanup regularly.

> [!important]
> Teardown is part of the job. A job isn't finished until its machine is provably gone.

## From sandbox to platform

One sandbox provider describes three waves. Sandboxes first ran AI-generated snippets for data analysis, then whole web apps, and then containers and full clusters for agents that run long tasks.

Its argument: an agent in production needs more than a fast-booting VM. It needs its own storage, a firewall, networking between sandboxes, observability, CPU and memory that scale on the fly, browsers, and safely stored secrets. Competing only on cold-start time and price per vCPU-hour fit the first wave, not long-running agents ([[software-factory|Software Factory]]).

Related: [[microvm-sandbox-internals|How MicroVM Sandboxes Work]], [[multi-tenant-agent-runtime|Multi-Tenant Agent Runtime]], [[async-jobs|Async Jobs]], [[virtual-memory|Virtual Memory]].

When the sandboxed workload is a coding agent that needs selective internet access (model APIs, git hosts, registries) rather than total offline isolation, see [[network-first-agent-sandboxing|Network-First Agent Sandboxing]] for L4/L7 egress filtering and proxy-side credential swapping.

## Sources

- [Sandboxes are dead](https://x.com/mlejva/status/2111102659377946821)
