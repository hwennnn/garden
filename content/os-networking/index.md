---
title: OS Networking
tags: [os-networking, hub]
date: 2026-10-26
aliases: [OS and Networking]
description: "Processes, memory, locks, and the transport between machines."
---

This section covers what one machine does with processes, memory, and locks, and how bytes travel between machines. Python's threads and async live on [[Python]].

```mermaid
flowchart LR
  P[Processes and threads] --> M[Virtual memory]
  P --> L[Locks and IPC]
  L --> N[TCP, UDP, HTTP]
  N --> R[Request path]
```

## Processes and memory

A **process** has its own address space. A **thread** shares the address space of its process. That is why switching threads is cheaper: the CPU keeps the same page tables, while a process switch changes them and usually loses cached address translations (the TLB).

- [[Processes and Threads]]: what a context switch costs
- [[Coroutines]]: tasks that pause and resume in user space, without a kernel switch
- [[Virtual Memory]]: page tables, the TLB, and page faults

## Coordination

When threads share data, they need a way to take turns. A **mutex** puts a waiting thread to sleep. A **spinlock** keeps the waiting thread busy in a loop, which only pays off when the protected section is very short.

- [[Locks and Atomics]]: mutex versus spinlock, atomics, and memory order
- [[Interprocess Communication]]: pipes, sockets, and shared memory between processes that do not share an address space

## The network and the host

TCP gives one ordered, reliable byte stream per connection. UDP sends separate datagrams with no delivery promise, and it can multicast one packet to many receivers.

- [[TCP and UDP]]: the handshake, message framing, and when UDP plus a recovery channel beats TCP
- [[HTTP Versions]]: what changes from HTTP/1.1 to HTTP/2 to HTTP/3
- [[request-path|Request Path]]: one browser request from URL to response, through DNS and TLS
- [[Linux Tools]]: commands for connections, files, and permissions

A good reading order: [[Processes and Threads]], [[Virtual Memory]], [[Locks and Atomics]], then [[TCP and UDP]].
