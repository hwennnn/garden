---
title: Processes and Threads
tags: [os-networking]
date: 2026-10-26
aliases: [process, thread]
description: "A process owns an address space. A thread is a scheduled execution that shares that process's resources."
---

A process is a running program with its own memory (address space), its own table of open files, and other resources. A thread is one line of execution inside a process that the scheduler puts on a CPU. Threads in the same process share its memory and files, but each has its own stack, registers, and thread-local storage.

The OS keeps processes out of each other's memory. Every process has at least one thread. A machine runs as many threads at the same moment as it has cores, and the scheduler takes turns among the rest.

```mermaid
flowchart TB
  Process[process] --> Address[address space]
  Process --> Files[file descriptor table]
  Process --> T1[thread 1]
  Process --> T2[thread 2]
  T1 --> S1[own stack and registers]
  T2 --> S2[own stack and registers]
```

## What does a switch cost?

A context switch saves the current thread's registers, program counter, and stack pointer, then loads the next one's. The direct cost is on the order of microseconds. The hidden cost is usually bigger: the new task starts with cold caches.

Switching to another **process** also swaps the page table (the CR3 register on x86). That can flush the TLB, the cache of address translations, unless the CPU tags entries with PCID or ASID. See [[Virtual Memory]].

Switching between **threads** of the same process is cheaper. The page table stays, the TLB isn't flushed, and caches stay warmer. On Linux both processes and threads are created with `clone`, just with different flags.

> [!important]
> Threads share everything, including failure. One thread that crashes with a fatal signal takes down the whole process.

## Scheduling

Linux scheduling is preemptive: a timer interrupt lets the kernel take the CPU back. Classic policies are FIFO, round robin, priority, and multilevel feedback queues (MLFQ). For normal tasks, Linux used CFS up to kernel 6.5 and moved to EEVDF in 6.6. Both share the CPU by tracking each task's virtual run time.

Real-time tasks use `SCHED_FIFO` or `SCHED_RR`. To pin a thread to a core, use `taskset` or `sched_setaffinity`. Latency-sensitive setups also keep other work off those cores with `isolcpus`.

## Creating processes

`fork` copies the calling process. Linux does this lazily with copy-on-write pages, so memory is only copied when one side writes. `fork` returns 0 in the child and the child's pid in the parent.

```c
pid_t pid = fork();
if (pid == 0) {
    execlp("ls", "ls", "-l", NULL);  // child becomes ls
} else {
    waitpid(pid, NULL, 0);           // parent reaps the child
}
```

`exec` replaces the program but keeps open file descriptors unless they were opened with `O_CLOEXEC`. If the parent never calls `wait`, the finished child stays as a **zombie**. If the parent exits first, init adopts the **orphan**.

File descriptors are small integers indexing the process's fd table. 0, 1, and 2 are stdin, stdout, and stderr. A shell redirects output by calling `dup2` to point fd 1 at a file.

## Process vs thread vs coroutine

- **Process**: separate memory. Use it when you want isolation.
- **Thread**: shared memory, cheaper switches. Use it when tasks need the same data.
- **[[Coroutines|Coroutine]]**: switches in user space without the kernel. It doesn't use another core by itself.

## Sources
- [fork(2)](https://man7.org/linux/man-pages/man2/fork.2.html)
- [wait(2)](https://man7.org/linux/man-pages/man2/wait.2.html)
- [EEVDF scheduler](https://docs.kernel.org/scheduler/sched-eevdf.html)
