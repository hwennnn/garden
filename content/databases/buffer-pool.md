---
title: Buffer Pool
tags: [databases]
date: 2026-10-26
description: The buffer pool keeps table and index pages in memory and writes a dirty page back before its frame is reused.
---

The buffer pool is the database's own in-memory cache of disk pages. The engine can only read or change a page once it's in memory, so every request first asks the pool. A hit returns the cached copy, called a frame. A miss reads the page in from disk. To the rest of the engine, the whole database looks like it lives in memory.

## Dirty pages and pins

The pool is a **write-back** cache. Changing a page just marks it dirty and leaves it in memory; a write-through cache would push every change to disk right away. Write-back is faster, and it's why [[ARIES Recovery]] needs a log: a committed change can sit in a dirty frame until a later flush.

The page table maps page id → frame and also keeps a **pin count**:

- A thread pins a page before using it. A pinned frame can't be evicted.
- A pin doesn't stop other transactions from reading the page. That's [[Locking]]'s job.
- A **latch** is the short critical section around the frame itself.

## Choosing a page to evict

If every frame is pinned, the pool cannot admit another page. Otherwise a replacement policy picks a victim. Least recently used (LRU) evicts the page with the oldest access. CLOCK approximates that with a reference bit and a hand sweeping a circle: a set bit is cleared, a clear bit is the victim.

Both suffer from sequential flooding. A scan touches many pages once, looks like the hottest traffic, and pushes out pages other queries still need. For that scan, the page just read is often the best victim.

| Piece | Lives where | Job |
| --- | --- | --- |
| Page directory | On disk, often cached | Page id to location in the file |
| Page table | Memory only | Page id to frame, plus dirty flag and pin count |
| Frame | The pool | The page image the rest of the engine reads |

A clean victim is dropped. A dirty victim must be written first, or the frame's changes disappear. A background writer walks dirty pages and clears the flag once the write is durable, so a later eviction is cheap. Engines also have to decide about the operating system's page cache, which can flush a dirty page at any moment. PostgreSQL goes through it. Most other engines bypass it with direct I/O.

## InnoDB's buffer pool

InnoDB's buffer pool caches table and index pages (not query results). On a dedicated server it's common to give it up to 80% of RAM.

It uses a tweaked LRU list:

- By default the "old" sublist is 3/8 of the list.
- A newly read page (for a query or read-ahead) goes in at the midpoint, the head of the old sublist.
- A real access makes it "young" and moves it to the head. Untouched pages drift to the tail and get evicted.

A full scan, or read-ahead touched only once, can still flood the young side and push out useful pages. On 64-bit servers you can split the pool into several instances so sessions fight less over one list.

Dirty InnoDB pages are modified images not yet in the data files. Page cleaner threads flush them. Early flushing starts at a low water mark, 10 percent dirty by default, so the pool is less likely to hit the 90 percent mark where flushing becomes aggressive. Fuzzy checkpointing spreads those writes out. It does not stop SQL to flush the whole pool at once. Redo can still cover a committed change whose page has not been written. See [[ARIES Recovery]] for that log, and [[B+ Trees]] for the pages a lookup actually requests.

## Sources

- [CMU 15-445 notes: buffer pools](https://15445.courses.cs.cmu.edu/fall2025/notes/04-bufferpool.pdf)
- [MySQL: InnoDB buffer pool](https://dev.mysql.com/doc/refman/8.4/en/innodb-buffer-pool.html)
- [MySQL: buffer pool flushing](https://dev.mysql.com/doc/refman/8.4/en/innodb-buffer-pool-flushing.html)
- [MySQL: InnoDB checkpoints](https://dev.mysql.com/doc/refman/8.4/en/innodb-checkpoints.html)
