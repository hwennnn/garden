---
title: Interprocess Communication
tags: [os-networking]
date: 2026-10-26
aliases: [IPC, mmap]
description: "Processes can't read each other's memory, so they exchange data through pipes, sockets, message queues, signals or shared memory."
---

Interprocess communication (IPC) is how separate processes pass data or signals to each other. Each process has its own private memory, so they need the kernel's help to talk.

The options split into two groups. Most of them **copy** bytes through the kernel. Shared memory instead **maps** the same physical pages into both processes, so nothing is copied.

```mermaid
flowchart LR
  A[Process A] -- write --> K[(Kernel buffer)] -- read --> B[Process B]
  C[Process C] <--> S[(Shared pages)] <--> D[Process D]
```

## The main options

| Mechanism | What it is | Typical use |
|---|---|---|
| Pipe | one-way byte stream between a parent and child | `ls \| grep txt` in a shell |
| FIFO (named pipe) | a pipe with a name in the filesystem, so unrelated processes can use it | simple producer and consumer scripts |
| Unix domain socket | a two-way socket addressed by a file path, same machine only | a local database or Docker daemon |
| TCP or UDP socket | the same API across machines | anything over a network |
| Message queue | the kernel keeps whole messages, not a byte stream | small typed messages |
| Signal | a tiny notification like `SIGTERM` | "please shut down" |
| Shared memory | the same pages mapped into both processes | large or very frequent data |

A named pipe in two lines of shell:

```bash
mkfifo myfifo
echo "hello from writer" > myfifo &   # blocks until a reader opens it
cat myfifo                            # prints: hello from writer
```

## Shared memory and mmap

`mmap` maps a file, or plain anonymous memory, into a process's address space. Pages load lazily on first touch (a page fault). With `MAP_SHARED`, writes are visible to every process mapping the same thing, and file-backed writes go back to the file. With `MAP_PRIVATE`, each process gets its own copy-on-write view.

Here a child process writes into an anonymous shared mapping and the parent reads it:

```python
import mmap, os
buf = mmap.mmap(-1, 16)          # anonymous, shared by default on Unix
pid = os.fork()
if pid == 0:
    buf[:5] = b"hello"; os._exit(0)
os.waitpid(pid, 0)
print(buf[:5])                   # b'hello'
```

Between unrelated processes, `shm_open` gives the shared region a name that both can open before calling `mmap`.

> [!important]
> Shared memory is the fastest option because no bytes are copied, but the kernel no longer orders access for you. You need your own synchronization, such as a mutex or a lock-free queue. See [[Locks and Atomics]].

## Why copies and syscalls cost

Every pipe or socket read and write is a system call: a switch from your program into the kernel and back. That switch costs far more than an ordinary function call. Linux avoids it for a few hot calls like `clock_gettime` through the vDSO, a small piece of kernel code mapped into every process. For more on mappings and page faults, see [[Virtual Memory]].

## Sources

- [pipe(7)](https://man7.org/linux/man-pages/man7/pipe.7.html)
- [fifo(7)](https://man7.org/linux/man-pages/man7/fifo.7.html)
- [unix(7)](https://man7.org/linux/man-pages/man7/unix.7.html)
- [mmap(2)](https://man7.org/linux/man-pages/man2/mmap.2.html)
- [shm_overview(7)](https://man7.org/linux/man-pages/man7/shm_overview.7.html)
- [vdso(7)](https://man7.org/linux/man-pages/man7/vdso.7.html)
- [Python docs: mmap](https://docs.python.org/3/library/mmap.html)
