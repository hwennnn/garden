---
title: Sandbox Runtime Comparison
description: Comparing Linux containers, gVisor, Kata Containers, and Firecracker microVMs for isolating untrusted agent code and tools.
tags: [system-design, security]
date: 2026-12-24
---

A **sandbox runtime** is the isolation layer that separates an agent's shell commands or untrusted code from the host machine. Standard Linux containers (like Docker) use **namespaces** to hide other processes and files, but every container still talks directly to the same shared Linux **kernel** (the core of the operating system). When an agent runs untrusted code or visits hostile websites, a single kernel bug can break out of a standard container.

**Concrete example.** Running your own trusted microservice in a Docker container (`runc`) is usually fine. Running arbitrary Python or bash scripts written by an AI agent—or fetched from an untrusted repo—calls for either a userspace syscall interceptor like **gVisor** or a dedicated guest kernel inside a **microVM** like Firecracker or Kata Containers.

For the Linux internals behind Firecracker snapshots and egress firewalls, see [[microvm-sandbox-internals|How MicroVM Sandboxes Work]]. For job lifecycle and artifact quarantine, see [[untrusted-code-sandbox|Untrusted Code Sandbox]].

```mermaid
flowchart TB
  subgraph Containers["runc (Container)"]
    CApp[Agent process] --> HostK1[Shared host Linux kernel]
  end
  subgraph gVisor["gVisor (runsc)"]
    GApp[Agent process] --> Sentry[Userspace Sentry kernel]
    Sentry -->|filtered syscalls| HostK2[Host Linux kernel]
  end
  subgraph MicroVM["Kata Containers / Firecracker"]
    MApp[Agent process] --> GuestK[Dedicated guest Linux kernel]
    GuestK --> VMM[VMM over KVM]
    VMM --> HostK3[Host Linux kernel]
  end
```

## Four isolation layers

- **Standard containers (`runc`):** isolate filesystems, PIDs, and networks with Linux namespaces, cap resources with cgroups v2, and filter syscalls with seccomp. Every container still shares the host kernel, so one kernel bug exposes the host.
- **gVisor (`runsc`):** places a userspace application kernel called Sentry between the container and the host. Sentry intercepts and implements most Linux syscalls itself, passing only a narrow set to the host kernel ([gVisor Security Model](https://gvisor.dev/docs/architecture_guide/security/)).
- **Firecracker:** a minimal Rust virtual machine monitor (VMM) built on KVM. Each workload runs its own guest kernel with only a few virtio devices (disk, network, vsock), booting in roughly 100–200 ms or restoring from a snapshot in under 200 ms ([Firecracker](https://github.com/firecracker-microvm/firecracker); [Sandboxes from 0 to 1](https://x.com/heman10x/status/2127188624735457667)).
- **Kata Containers:** an OCI-compatible container runtime that wraps each pod or container in a lightweight VM using Firecracker, Cloud Hypervisor, or QEMU. It gives Kubernetes teams hardware virtualization without writing a custom VM orchestrator ([Kata Containers Architecture](https://github.com/kata-containers/kata-containers/blob/main/docs/design/architecture/README.md)).

## How they compare

| Runtime | Isolation boundary | Startup | Overhead | Best fit |
|---|---|---|---|---|
| `runc` container | Shared host kernel (namespaces + seccomp) | Tens of ms | Near-zero | Trusted internal workloads only |
| gVisor (`runsc`) | Userspace syscall kernel (Sentry) | ~50–150 ms | High on syscall-heavy or disk I/O workloads | Multi-tenant cloud containers without nested KVM |
| Kata Containers | Hardware VM (KVM) with OCI/K8s integration | ~200–500 ms | Moderate memory per pod; fast native syscalls inside guest | Production Kubernetes fleets needing VM isolation |
| Firecracker (direct) | Hardware VM (KVM) with custom control plane | ~100–200 ms boot; ~190 ms snapshot restore | Lowest VM memory footprint; high clone density via CoW | Dedicated agent sandbox platforms and serverless fleets |

## Choosing for agent workloads

Use **gVisor** when you cannot access `/dev/kvm` (for example, on non-bare-metal cloud VMs) and want drop-in container compatibility. Watch out for heavy filesystem or network I/O, such as `npm install` or large builds, where userspace syscall interception slows execution noticeably ([Kata vs Firecracker vs gVisor](https://northflank.com/blog/kata-containers-vs-firecracker-vs-gvisor)).

Use **Kata Containers** when your platform already runs on Kubernetes bare-metal nodes and you want pods, CNI networking, and standard OCI images backed by microVMs.

Use **Firecracker directly** when sub-second snapshot restore, copy-on-write RAM sharing, and custom network-namespace egress gateways matter more than Kubernetes pod abstractions. Keep durable run state outside the sandbox so a killed or compromised VM never loses workflow progress ([[durable-runs|Durable Runs]]).

> [!important]
> Kernel isolation does not fix network egress or credential theft. Pair any runtime with default-deny egress rules and [[agent-credential-brokering|short-lived credentials]] outside the guest.

Runtime isolation alone does not stop a prompt-injected agent from exfiltrating secrets over allowed HTTPS connections; pair it with [[network-first-agent-sandboxing|Network-First Agent Sandboxing]].

## Sources

- [gVisor Security Model](https://gvisor.dev/docs/architecture_guide/security/)
- [Kata Containers Architecture](https://github.com/kata-containers/kata-containers/blob/main/docs/design/architecture/README.md)
- [Firecracker](https://github.com/firecracker-microvm/firecracker)
- [Kata Containers vs Firecracker vs gVisor](https://northflank.com/blog/kata-containers-vs-firecracker-vs-gvisor)
- [Sandboxes from 0 to 1](https://x.com/heman10x/status/2127188624735457667)
- [Sandboxes are dead](https://x.com/mlejva/status/2111102659377946821)
