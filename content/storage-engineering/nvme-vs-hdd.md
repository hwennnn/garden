---
title: NVMe vs HDD
description: How spinning disks and NVMe flash differ in latency, parallelism, and write behavior, and what that means for storage design.
tags: [storage-engineering]
date: 2026-10-26
---

A hard disk (HDD) is a spinning platter with a moving head. An NVMe SSD is flash memory on the PCIe bus. They differ by orders of magnitude in random access cost, and storage designs are built around those differences.

## Hard disks

To read, an HDD moves its head to the right track (a seek), then waits for the sector to spin underneath (rotational latency). Those mechanical delays dominate random reads, so reading in order is far faster than jumping around.

Designs for disks avoid random I/O: append-only logs, big sequential compactions ([[lsm-trees|LSM Trees]]), and I/O schedulers that reorder requests.

## NVMe flash

The NVMe protocol allows up to 65,535 I/O queues with up to 65,536 commands each. Drives reach their rated speed only with many requests in flight. One thread doing one read at a time sees much less.

Flash has its own rules:

- You can't overwrite a page in place. Pages are erased in larger **erase blocks**, so the drive's **flash translation layer** writes new data elsewhere and cleans up later with **garbage collection**. That extra copying is **write amplification**, and it causes latency spikes under heavy random writes.
- **TRIM/discard** tells the drive which blocks are free.
- **Endurance** is finite.
- Many consumer devices have a **volatile write cache**, so durability depends on explicit cache flushes ([[page-cache-and-fsync|Page Cache, fsync, and Durability]]).

| | HDD | NVMe SSD |
|---|---|---|
| Random access cost | Seek plus rotation | No mechanical delay |
| Parallelism | One actuator | Many deep queues |
| Sequential vs random gap | Huge | Small |
| Main hidden cost | Seeks | GC, write amplification |

## Design consequences

- On fast drives, software becomes the bottleneck: syscalls, copies and interrupts. io_uring and polling cut that per-I/O cost.
- Benchmark with fio at the queue depth and block size your program really uses. Look at tail latency, not just the average ([[performance-tooling|Performance Tooling]]).

> [!important]
> On an HDD, avoid seeks. On NVMe, keep many requests in flight and keep the software cost of each one small.

## Sources

- [NVM Express specifications](https://nvmexpress.org/specifications/)
- [The unwritten contract of solid state drives (EuroSys 2017)](https://pages.cs.wisc.edu/~jhe/eurosys17-he.pdf)
- [Efficient I/O with io_uring](https://kernel.dk/io_uring.pdf)
- [fio documentation](https://fio.readthedocs.io/en/latest/fio_doc.html)
- [NVM Express (overview)](https://en.wikipedia.org/wiki/NVM_Express)
- [Hard disk drive performance characteristics](https://en.wikipedia.org/wiki/Hard_disk_drive_performance_characteristics)
- [Explicit volatile write back cache control](https://docs.kernel.org/block/writeback_cache_control.html)
