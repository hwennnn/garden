---
title: Sandbox Filesystem Snapshots and Warm Pools
description: How copy-on-write filesystem snapshots, VM/process restore hazards, warm pool sizing, and session hibernation keep agent sandboxes fast and isolated.
tags: [system-design, ai-infra, sandboxing]
date: 2027-01-01
---

A coding agent that waits 15 seconds for a container image pull and `npm install` before running its first command feels broken. **Filesystem snapshots** and **warm pools** cut sandbox startup from tens of seconds to under a second—while keeping every tenant isolated in its own disposable environment.

## Copy-on-write filesystem snapshots

Instead of copying a 4 GB root filesystem for every agent run, sandbox platforms mount a shared read-only base image and give each sandbox a thin writable layer that allocates blocks only when modified (**copy-on-write**, or CoW):

| Mechanism | Layer | Snapshot & clone speed | Trade-offs |
|---|---|---|---|
| **OverlayFS** | Linux VFS (file-level) | Instant mount | Copies entire file on first write (slow if a sandbox touches a huge SQLite DB); standard for containers |
| **dm-thin / ZFS / Btrfs** | Block or filesystem-level | Milliseconds (O(1) metadata clone) | Copies only dirty 4 KB–64 KB blocks; ideal for Firecracker microVM rootfs clones |
| **Lazy image loading (FUSE / eStargz)** | User-space or kernel block fetch | Starts before image download finishes | First read of an uncached file pays network RTT; requires local NVMe read cache |

For coding agents, platforms layer **tiered snapshots**: a base OS + toolchain image at the bottom, a periodically rebuilt **repo snapshot** (with `git fetch` and dependencies already compiled) in the middle, and a per-run writable CoW diff on top. Branching a sandbox to try two candidate fixes in parallel becomes a millisecond metadata clone. This gives [[ai-infra/agent-search-and-reflection|tree search]] the reversibility it needs, and lets [[ai-infra/agent-benchmarks-and-replay|evaluation replays]] start from the same files.

## Snapshot restore hazards

Restoring a paused microVM (such as a [Firecracker snapshot](https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md)) or a checkpointed Linux process (`CRIU`) clones RAM and CPU registers directly, skipping kernel boot. That speed introduces four subtle bugs if you restore the same snapshot into multiple sandboxes:

1. **Identical RNG state.** Two clones restored from the same memory image start with the exact same PRNG state unless you re-seed the guest kernel via `virtio-rng` or `VMGENID` immediately on resume. Otherwise two sandboxes can generate colliding UUIDs or TLS nonces.
2. **Stale wall clocks.** The guest clock freezes at snapshot time. Sync time via KVM paravirtual clocks or `chrony` right after restore, or TLS certificate validation and JWT expiry checks fail immediately.
3. **Duplicate network identity.** Never snapshot active TCP sockets, DHCP leases, or static IPs. Re-assign a fresh MAC/IP pair and virtual NIC namespace on every restore (see [[network-first-agent-sandboxing|Network-First Agent Sandboxing]]).
4. **Demand-paging latency spikes.** Restoring a 2 GB memory file lazily via `userfaultfd` finishes the API call in milliseconds, but the first touch of each memory page faults from disk or object storage. Pre-warm hot pages or keep memory snapshots on local NVMe.

## Warm pools and hibernation

Even with snapshots, cold-starting a sandbox on demand during a traffic burst can saturate local disk I/O. A **warm pool** maintains a buffer of already-booted, idle sandboxes waiting to be claimed.

```mermaid
flowchart LR
    B[Base + repo snapshot] -->|background refill| W[Warm pool: idle sandboxes]
    Req[Agent run request] -->|claim in <200ms| W
    W --> A[Active sandbox]
    A -->|idle > 5 min| H[Hibernate: snapshot to S3/NVMe]
    H -->|user returns| A
    A -->|run finished| D[Destroy: never recycle]
```

Size the warm pool using **Little's Law** plus burst headroom: if peak arrivals are `lambda = 5 sandboxes/s` and restoring a replacement from snapshot takes `T_refill = 2 s`, the steady-state refill pipeline needs `5 * 2 = 10` sandboxes; add a safety buffer (e.g., 2×–3× peak burst) so requests never fall back to cold boot.

Two lifecycle rules keep warm pools safe and affordable:

- **Single-use disposal.** Once an untrusted agent runs code inside a sandbox, **destroy it** when the task ends. Never clean and return a used sandbox to the warm pool—residual background processes, `/tmp` files, or tampered binaries leak across tenants.
- **Hibernate idle interactive sessions.** Agents waiting on human approval or slow LLM calls should not pin host RAM for hours. Pause the microVM, flush dirty memory and disk diffs to object storage, release the host slot, and resume on the next turn.

> [!important]
> Fast startup comes from CoW repo snapshots and a small warm pool; safety comes from single-use disposal and re-seeding RNG, clocks, and network state on every snapshot restore.

Related: [[microvm-sandbox-internals|How MicroVM Sandboxes Work]], [[sandbox-runtime-comparison|Sandbox Runtime Comparison]], [[untrusted-code-sandbox|Untrusted Code Sandbox]].

## Sources

- [Firecracker Snapshotting Support](https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md)
- [Linux OverlayFS Documentation](https://docs.kernel.org/filesystems/overlayfs.html)
- [Linux Device Mapper Thin Provisioning](https://docs.kernel.org/admin-guide/device-mapper/thin-provisioning.html)
