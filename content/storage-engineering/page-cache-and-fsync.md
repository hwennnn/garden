---
title: Page Cache, fsync, and Durability
description: Why a successful write is not durable, what fsync and fdatasync guarantee, and the pitfalls that lose acknowledged data.
tags: [storage-engineering]
date: 2026-10-26
---

On Linux, `write()` usually copies data into the **page cache** and returns. The kernel writes dirty pages to the device later. Until then a power loss or kernel crash loses the data, even though the application saw success.

## What each call promises

| Call | Guarantee |
|---|---|
| `write()` | Data is in the page cache, visible to other readers |
| `fdatasync(fd)` | File data and the metadata needed to read it (such as size) reach stable storage |
| `fsync(fd)` | Data and all inode metadata reach stable storage |
| `fsync(dir_fd)` | Directory entries (a newly created or renamed name) are durable |
| `O_DIRECT` | Bypasses the page cache, but is not itself a durability guarantee |
| `O_DSYNC` / `O_SYNC` | Every write behaves as if followed by fdatasync / fsync |

The device also has a volatile write cache. Linux exposes explicit cache flushes and Force Unit Access (FUA) writes so filesystems can make data durable on such devices ([[nvme-vs-hdd|NVMe vs HDD]]).

## Safe file replacement

```c
fd = open("data.tmp", O_WRONLY|O_CREAT|O_TRUNC, 0644);
write(fd, buf, len);
fsync(fd);                 /* contents durable */
close(fd);
rename("data.tmp", "data");/* atomic name swap */
dfd = open(".", O_RDONLY|O_DIRECTORY);
fsync(dfd);                /* the rename is durable */
```

Without the first fsync, the rename can reach disk before the data; without the directory fsync, the rename itself is not guaranteed durable (fsync(2) says the directory needs its own fsync).

## Pitfalls

- **fsync errors are not retryable.** In the 2018 "fsyncgate" discussion, PostgreSQL developers learned that after a writeback error Linux filesystems usually discard the affected pages and mark them clean, so retrying fsync can succeed while the data is gone. PostgreSQL now PANICs on fsync failure and recovers from its WAL; the change was backpatched to 9.4.
- **Only open descriptors hear about errors.** Since Linux 4.13 (the errseq_t work), a writeback error is reported on the next fsync of every file descriptor that was open when it happened. Writing and closing without fsync never sees it.
- **Ordering is not durability.** Two writes are not persisted in program order without a sync between them; logs need a sync before the data they protect ([[redo-undo-and-binary-log|Redo, Undo, and the Binary Log]]).
- A study of eleven applications, including databases, key-value stores, and version control, found 60 crash-consistency vulnerabilities that depend on how the filesystem persists updates.

fsync is slow, so databases use **group commit**: they batch many transactions' log records and pay for one fsync.

> [!important]
> Durable means fsynced file, fsynced parent directory, and a device that honors flushes. Treat an fsync failure as data loss, not a transient error.

## Sources

- [fsync(2) man page](https://man7.org/linux/man-pages/man2/fsync.2.html)
- [PostgreSQL's fsync() surprise (LWN)](https://lwn.net/Articles/752063/)
- [Improved block-layer error handling (LWN)](https://lwn.net/Articles/724307/)
- [All file systems are not created equal (OSDI 2014)](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/pillai)
- [Can applications recover from fsync failures? (USENIX ATC 2020)](https://www.usenix.org/conference/atc20/presentation/rebello)
- [PostgreSQL wiki: fsync errors](https://wiki.postgresql.org/wiki/Fsync_Errors)
- [Explicit volatile write back cache control](https://docs.kernel.org/block/writeback_cache_control.html)
- [open(2) man page](https://man7.org/linux/man-pages/man2/open.2.html)
