---
title: Data Corruption Debugging
description: How storage systems detect corruption with checksums, and how to trace it back to hardware, kernel, allocator, or compiler causes.
tags: [storage-engineering]
date: 2026-10-26
---

Silent data corruption is when a read returns the wrong bytes and nothing reports an error. Studies of large fleets have traced it to disks, controllers, memory and CPUs, and software bugs add more. A storage system has to notice it, stop it spreading, and find where it came from.

## Detect: end-to-end checksums

A checksum is a short fingerprint of a block. Compute it on write, check it on read, and a mismatch tells you the bytes changed.

```mermaid
flowchart LR
  W["write: compute checksum"] --> S["store data and checksum apart"]
  S --> R["read or scrub: recompute and compare"]
  R -->|match| OK["return data"]
  R -->|mismatch| FIX["repair from a replica"]
```

- **Pick a fast hash.** CRC32C has hardware support and xxHash is common. Use a cryptographic hash only when you also worry about tampering.
- **Store the checksum apart from the data.** ZFS keeps it in the parent block pointer. A checksum stored inside the block can't catch a write that landed in the wrong place or never happened.
- **Check in the background too.** Scrubbing reads cold data on a schedule, so bad copies get repaired from a replica before anyone needs them ([[distributed-file-systems|Distributed File Systems]]).
- **Compute it as early as possible.** If a buggy layer corrupts the data before you checksum it, the checksum faithfully protects the wrong bytes.

## Localize

Ask where the bad bytes first appear:

| Clue | Suspect |
|---|---|
| Single flipped bits, one machine | Memory (check ECC logs), CPU |
| Whole sector of zeros or old data | Lost or misdirected write, fsync handling ([[page-cache-and-fsync|Page Cache, fsync, and Durability]]) |
| Corruption after a specific code path, any machine | Software bug |
| Freed object contents in live data | Use-after-free or double free |
| Only one build or optimization level | Undefined behavior or compiler bug |

## Allocator and memory bugs

Use-after-free, buffer overflows and data races damage memory far from the line that caused them, so the crash points at the wrong place.

- **AddressSanitizer** finds out-of-bounds access and use-after-free.
- **ThreadSanitizer** finds data races.
- **MemorySanitizer** finds reads of uninitialized memory ([[performance-tooling|Performance Tooling]]).
- **Canaries** (known magic values in a struct) can be checked at boundaries to catch overwrites early.

## Compiler bugs

Real compiler bugs are much rarer than undefined behavior (UB) in your own code, which the optimizer is allowed to exploit. Rule out UB first with UBSan. If corruption depends on the compiler version or flags, bisect the flags, reduce the case (C-Reduce), and compare generated assembly. Random program testing with Csmith found more than 325 previously unknown bugs in mainstream C compilers, including GCC and LLVM.

> [!important]
> Checksum end to end, keep a reproducer, and treat "only on one machine" and "only in one build" as the two most informative facts.

## Sources

- [An analysis of data corruption in the storage stack (FAST 2008)](https://www.usenix.org/conference/fast-08/analysis-data-corruption-storage-stack)
- [Silent data corruptions at scale (arXiv 2021)](https://arxiv.org/abs/2102.11245)
- [End-to-end data integrity for file systems: a ZFS case study (FAST 2010)](https://www.usenix.org/conference/fast-10/end-end-data-integrity-file-systems-zfs-case-study)
- [AddressSanitizer](https://clang.llvm.org/docs/AddressSanitizer.html)
- [Finding and understanding bugs in C compilers (PLDI 2011)](https://users.cs.utah.edu/~regehr/papers/pldi11-preprint.pdf)
- [C-Reduce](https://github.com/csmith-project/creduce)
