---
title: Slotted Pages
description: How a fixed-size page stores variable-length records through a slot directory, and why the reader must bounds-check every slot.
tags: [databases]
date: 2026-10-26
---

A **slotted page** is a page layout that stores variable-length records inside a fixed-size page. A small array of slots at the front says where each record starts and how long it is. It is the most common page layout in databases today.

A **page** is the fixed-size block a storage engine reads, writes and caches, usually somewhere between 1 and 16 KB. Pages are cached in the [[buffer-pool|Buffer Pool]], and [[b-plus-trees|B+ Trees]] are built out of them.

## How the space is used

The page has three parts:

- A **header** with metadata such as the number of slots and where free space starts.
- A **slot array** that grows from the front. Each slot is an (offset, length) pair.
- **Record bytes** that grow from the back toward the front.

The page is full when the slot array and the records meet in the middle.

Here is a 64-byte toy page with an 8-byte header and two records:

```text
bytes  0..1     2       3         4..5      6..7
      [magic] [ver=1] [slots=2] [free=16] [end=49]
bytes  8..11         12..15        16..48   49..55    56..63
      [slot0=56,8]  [slot1=49,7]  [free]   [record1] [record0]
```

Slot 0 says "record 0 starts at byte 56 and is 8 bytes long". The free gap runs from byte 16 (end of the slot array) to byte 48 (just before the newest record).

## Why the indirection?

Other parts of the database point at a record by (page id, slot number), not by its byte offset. So the engine can move record bytes around inside the page and only update the slot.

That matters after deletes. Deleting a record frees its slot and leaves a hole. Free space can end up scattered in small gaps (fragmentation). Compaction slides the live records back together and rewrites their slot offsets, and every outside reference still works.

## Reading a slot safely

A page read from disk can be corrupt, so the reader should never trust a slot blindly. Check that the slot number exists and that offset plus length stays inside the page:

```python
import struct

def read(page, slot):
    _, _, nslots, _, _ = struct.unpack_from("<HBBHH", page, 0)
    if slot >= nslots:
        raise IndexError("no such slot")
    off, length = struct.unpack_from("<HH", page, 8 + 4 * slot)
    if off < 8 + 4 * nslots or off + length > len(page):
        raise ValueError(f"slot {slot} points outside the page")
    return bytes(page[off:off + length])
```

On the toy page this returns the 8 bytes of record 0. If slot 0 is corrupted to offset 61 and length 7, the record would end at byte 68 of a 64-byte page, and the check raises an error instead of reading garbage.

Page headers usually also carry a format version and a checksum. The checksum catches many torn or corrupted writes. Neither one tells you whether a record is logically up to date.

> [!important]
> A slot is a level of indirection: records can move inside the page while their (page, slot) address stays the same. Always bounds-check a slot before following it.

## Sources

- [CMU 15-445 lecture notes: Database Storage (Part I)](https://15445.courses.cs.cmu.edu/fall2024/notes/03-storage1.pdf)
- [CMU 15-445 lecture notes: Database Storage (Part II)](https://15445.courses.cs.cmu.edu/fall2024/notes/04-storage2.pdf)
- [Database Internals (O'Reilly)](https://www.oreilly.com/library/view/database-internals/9781492040330/)
