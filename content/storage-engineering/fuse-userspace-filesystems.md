---
title: FUSE and Userspace Filesystems
description: How FUSE routes filesystem calls from the kernel to a userspace daemon, and what that costs.
tags: [storage-engineering]
date: 2026-10-26
---

**FUSE** (Filesystem in Userspace) lets an ordinary program act as a filesystem. The kernel keeps a small FUSE module and forwards file operations to your program. You can write it in any language, and if it crashes, the kernel keeps running.

## The request path

```mermaid
sequenceDiagram
  participant App
  participant VFS as Kernel VFS
  participant F as FUSE module
  participant D as Userspace daemon
  App->>VFS: read(fd)
  VFS->>F: page cache miss
  F->>D: READ request on /dev/fuse
  D->>D: fetch bytes (disk, network, object store)
  D-->>F: reply
  F-->>App: data
```

The program (the daemon) opens `/dev/fuse`, mounts, then loops: read a request such as LOOKUP, GETATTR, OPEN, READ, WRITE or FSYNC, and write a reply.

The daemon gives each file an **inode number**. The kernel caches lookups and attributes, and sends FORGET when it no longer needs an inode.

## libfuse APIs

- **High-level API:** callbacks get paths, like `getattr("/a/b")`. Easy for small projects.
- **Low-level API:** callbacks get inode numbers and can reply later. Most production filesystems use this one.

A high-level `read` callback for a file that always contains `hello`:

```c
static int hello_read(const char *path, char *buf, size_t size,
                      off_t off, struct fuse_file_info *fi) {
    const char *s = "hello\n";
    size_t len = strlen(s);
    if (off >= len) return 0;
    if (off + size > len) size = len - off;
    memcpy(buf, s + off, size);
    return size;
}
```

## Costs and tuning

Every operation the kernel can't answer from cache makes two extra trips between kernel and user space, with context switches and data copies. A FAST 2017 study found the slowdown ranged from unnoticeable to 83% even after tuning, depending on workload and hardware, and CPU use rose by up to 31%.

Ways to claw it back:

- **Attribute and entry timeouts** let the kernel cache metadata. Longer is faster but may show stale data.
- **Page cache and writeback cache** let the kernel batch small writes.
- **Bigger read and write sizes** and more daemon threads cut per-request overhead.
- **splice** moves data without copying it through user-space buffers.

Network filesystems such as MooseFS and SeaweedFS mount through FUSE clients ([[distributed-file-systems|Distributed File Systems]]). Durability depends on how the daemon handles FSYNC ([[page-cache-and-fsync|Page Cache, fsync, and Durability]]).

> [!important]
> FUSE gives up some speed in exchange for safety and easy development. Cache as much as your consistency needs allow.

## Sources

- [FUSE kernel documentation](https://docs.kernel.org/filesystems/fuse/fuse.html)
- [libfuse](https://github.com/libfuse/libfuse)
- [To FUSE or not to FUSE: performance of user-space file systems (FAST 2017)](https://www.usenix.org/conference/fast17/technical-sessions/presentation/vangoor)
- [libfuse low-level operations](https://libfuse.github.io/doxygen/structfuse__lowlevel__ops.html)
