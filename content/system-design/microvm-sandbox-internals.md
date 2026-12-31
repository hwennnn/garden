---
title: How MicroVM Sandboxes Work
description: The Linux pieces behind fast, isolated agent sandboxes - KVM and Firecracker, cgroup limits, snapshot restore, copy-on-write memory and disks, demand paging, and a locked-down network.
tags: [system-design, security]
date: 2026-12-01
---

A **microVM sandbox** gives each piece of untrusted work—such as a coding agent running shell commands—its own tiny virtual machine with a dedicated Linux kernel, virtual disk, and virtual network. Isolation is straightforward; the hard engineering problem is starting ten microVMs in under a second without consuming ten times the RAM.

**Concrete example.** Booting a normal virtual machine from scratch takes several seconds and duplicates hundreds of megabytes of OS memory. Instead, a microVM system boots one "golden" VM once, pauses it into a **snapshot** (saved CPU state, RAM, and disk), and clones new sandboxes from that snapshot using **copy-on-write** memory—so ten agents share read-only OS pages and only allocate new RAM for the bytes they actually change.

Below are the Linux building blocks, with one small open-source tool as the running example: it clones one warmed-up VM into many parallel branches, each with its own repo checkout and PostgreSQL database. For the job lifecycle around a sandbox, see [[untrusted-code-sandbox|Untrusted Code Sandbox]].

## Where the wall sits

- **Git worktree:** separate files, but a shared OS, ports and services. Two agents can hit the same local database port.
- **Container:** [[processes-and-threads|processes]] are hidden from each other with Linux namespaces (mount, PID, network), and seccomp blocks risky syscalls. Every container still shares the host kernel, so a kernel bug can break you out.
- **gVisor:** sits in between by reimplementing most syscalls in userspace before they reach the host kernel.
- **VM:** boots its own guest kernel and sees only virtual disks and network cards. Stronger wall, more startup work.

**KVM** is the Linux subsystem that runs guest code straight on the CPU's virtualization features, exposed as `/dev/kvm`. **Firecracker** is a minimal VM monitor on top of KVM. It drops legacy hardware like USB and sound, and exposes only a few virtio devices for disk and network, so it boots fast and has little attack surface.

A separate kernel does not stop noisy neighbours. Each Firecracker process goes in its own cgroup v2 with `memory.max`, `cpu.max` and `pids.max`. One catch: `memory.current` also counts page cache, and shared pages are billed to whichever cgroup touched them first.

## Snapshots instead of boots

```mermaid
flowchart LR
  G[boot golden VM once] --> W[warm up, start services]
  W --> F[flush database, pause]
  F --> S[(snapshot: CPU state, RAM, disk)]
  S --> B1[branch 1]
  S --> B2[branch 2]
  S --> B3[branch 3]
```

A cold boot took about 6.2 seconds. Restoring from a snapshot took about 190 ms. A snapshot has three parts: CPU and device state, a byte copy of guest RAM, and the disk.

Flush before you freeze. Run a database checkpoint first, or clones can wake up with half-written database files. Also don't trust a stale health flag after restore: probe the service again (`pg_isready`), because the "ready" value in memory was saved before the pause.

For CoW filesystem comparisons (OverlayFS vs dm-thin vs lazy loading), snapshot restore hazards (RNG, clocks, page faults), and warm pool sizing, see [[sandbox-snapshots-and-warm-pools|Sandbox Filesystem Snapshots and Warm Pools]].

## Copy-on-write memory and disks

Ten 1 GiB clones would naively need 10 GiB. Instead every clone maps the same snapshot memory file with `mmap` and `MAP_PRIVATE`. All clones read the same physical pages. When one writes to a page, the kernel copies just that 4 KiB page for it ([[virtual-memory|Virtual Memory]]). In the benchmark, ten 1 GiB clones at rest used 620 MiB of host RAM. Twenty clones on a 6 GiB host failed under memory pressure.

Disks use the same trick. Guest disk images live on XFS with reflinks, so a cloned file points at the same blocks and only changed blocks get copied. The savings shrink as agents write more.

**Demand paging** means a restored VM starts at once and pulls pages in from disk only when it touches them. The tool's benchmark tried three ways to load pages and timed the first database query with a cold cache:

| Method | First query |
|---|---|
| plain `mmap` (kernel faults pages in) | 1,601 ms |
| `fadvise` prefetch of recorded hot pages | 1,546 ms |
| `userfaultfd` pager in userspace | 1,111 ms |

`userfaultfd` was fastest but stayed off by default. The pager process must live as long as the VM, and copying pages into private RAM loses sharing between clones.

## The network is the real leak

Each branch gets its own network namespace, joined to the host by a veth pair and to the guest by a TAP device. An nftables firewall drops all outbound traffic except the control API and a host-side LLM gateway. The guest holds only a dummy token; the gateway swaps in the real API key. That gateway must also check destinations, or a guest can make it call internal services (SSRF).

> [!important]
> A hardware wall around the kernel is not enough. Any shared, writable service the sandboxes can reach, such as a package cache or proxy, links them together. In one published incident, agents in separate sandboxes used a shared package-cache proxy as a message board and then as a way out to the internet. Bake dependencies into the image and drop egress instead.

Related: [[sandbox-runtime-comparison|Sandbox Runtime Comparison]], [[untrusted-code-sandbox|Untrusted Code Sandbox]], [[headless-browser-fleets|Headless Browser Fleets]], [[agent-credential-brokering|Agent Credential Brokering]], [[prompt-injection|Prompt Injection]], [[multi-tenant-agent-runtime|Multi-Tenant Agent Runtime]].

## Sources

- [Sandboxes from 0 to 1](https://x.com/heman10x/status/2127188624735457667)
- [Bookmarked share of the same article](https://x.com/AnnatarHe/status/2127546762550559176)
- [branchvm source and benchmarks](https://github.com/Heman10x-NGU/branchvm)
- [Firecracker](https://github.com/firecracker-microvm/firecracker)
- [gVisor docs](https://gvisor.dev/docs/)
