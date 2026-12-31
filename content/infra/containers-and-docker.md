---
title: Containers and Docker
description: How Linux namespaces, cgroups, and OverlayFS isolate a container process, and how to order Dockerfile layers so rebuilds stay fast.
tags: [infra, containers]
date: 2026-12-24
---

A **container** is an ordinary Linux program wrapped in kernel limits so it sees its own files, process list, and network ports without starting a second operating system. **Docker** is the tool that packages your app and its libraries into a reusable **image** (a read-only snapshot of files) and starts containers from it.

Why does this matter? Suppose your web app works on your laptop with Node 22, but the server has Node 18 and a missing system library. Without a container, the deploy crashes. With a container, you ship one image that carries Node 22 and every library your app needs, so it behaves the same way on your laptop and in production.

Containers start in milliseconds because they share the host's **kernel** (the core of the operating system that talks to hardware), unlike a virtual machine that boots a whole second OS. That shared kernel is also why running untrusted code from strangers needs a microVM boundary instead of a bare container ([[untrusted-code-sandbox|Untrusted Code Sandbox]], [[microvm-sandbox-internals|How MicroVM Sandboxes Work]]).

```mermaid
flowchart TD
  DF[Dockerfile] --> L1[Base OS layer]
  L1 --> L2[Dependency layer]
  L2 --> L3[App source layer]
  L3 --> OFS[OverlayFS merged rootfs]
  OFS --> P[Container process]
  NS[Namespaces: pid, net, mnt] --> P
  CG[cgroups: CPU & memory limits] --> P
```

## Three Linux building blocks

Linux builds containers out of three kernel features:

- **Namespaces** hide the rest of the machine from the process. Inside the container, your app thinks it is process ID 1 (the very first process), sees only its own network ports, and sees only its own folder tree.
- **cgroups (control groups)** cap how much hardware the process can use. You can limit a container to 512 MB of RAM; if it tries to use more, Linux's out-of-memory (OOM) killer stops that container instead of crashing the whole server.
- **Union filesystem (OverlayFS)** stacks read-only image layers under one thin writable layer. When two containers run the same image, they share the read-only layers on disk and in the host [[page-cache-and-fsync|page cache]], saving RAM.

## Dockerfile layer caching

A `Dockerfile` is a recipe of steps (`FROM`, `COPY`, `RUN`) that builds an image. Each step produces a cached layer. Docker reuses a cached layer only if the command and every copied file match the previous build; once one layer changes, every step below it runs again from scratch ([Docker build cache optimization](https://docs.docker.com/build/cache/optimize/), [Dockerfile cache prompt](https://x.com/DanielLockyer/status/2127105345688359231)).

Put steps that rarely change (installing libraries) above steps that change on every commit (copying your source code):

```dockerfile
FROM node:22-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY src ./src
RUN npm run build

FROM node:22-slim
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
CMD ["node", "dist/server.js"]
```

When you edit one line in `src/`, Docker sees that `package-lock.json` did not change, skips `npm ci`, and rebuilds in seconds. The second `FROM` block, a **multi-stage build**, copies only the compiled output into a fresh runtime image, leaving build tools behind so the final image is smaller and faster to pull.

| Choice | What you get |
|---|---|
| Single-stage image | Fast start, but the image also carries build tools, so it is larger |
| Multi-stage image | Fast start, with only the runtime files in the final image |
| MicroVM | Stronger isolation for untrusted code ([[microvm-sandbox-internals|How MicroVM Sandboxes Work]]) |

> [!important]
> Copy dependency lockfiles and install packages before copying source code; a single misplaced `COPY . .` invalidates your build cache on every edit.

Related: [[kubernetes|Kubernetes]], [[processes-and-threads|Processes and Threads]], [[microvm-sandbox-internals|How MicroVM Sandboxes Work]], [[sandbox-runtime-comparison|Sandbox Runtime Comparison]], [[paths/systems|Systems and Backend Roadmap]].

## Sources

- [Optimize cache usage in builds (Docker Docs)](https://docs.docker.com/build/cache/optimize/)
- [Dockerfile layer caching review](https://x.com/DanielLockyer/status/2127105345688359231)
