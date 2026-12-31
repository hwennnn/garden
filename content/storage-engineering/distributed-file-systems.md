---
title: Distributed File Systems
description: How distributed file systems split metadata from data, replicate chunks, and re-replicate after failures, with MooseFS and SeaweedFS as examples.
tags: [storage-engineering]
date: 2026-10-26
---

A distributed file system makes many machines look like one big disk with one folder tree. Most designs, starting with GFS, separate a small, strongly consistent **metadata service** from many **data servers** that store fixed-size pieces of files ([[mapreduce-and-gfs|MapReduce and GFS]]).

```mermaid
flowchart LR
  C[client / FUSE mount] -- "1: where is file X?" --> M[metadata servers]
  M -- "2: chunk ids and locations" --> C
  C -- "3: read/write bytes" --> D1[chunk server A]
  C --> D2[chunk server B]
  D1 -. heartbeats .-> M
  D2 -. heartbeats .-> M
```

## Metadata

The metadata service holds the namespace (directories, file names, attributes) and the map from files to chunks and chunks to servers. File bytes never pass through it, so one leader can serve many clients.

Losing this state means losing the file system, so it keeps a changelog and snapshots. To survive a dead metadata server, the log is copied elsewhere: SeaweedFS runs its masters as a [[raft|Raft]] group of three, while MooseFS streams changelogs to metaloggers ([[replicated-state-machines|Replicated State Machines]]).

## Chunks and replication

Files are split into chunks (64 MB in GFS, at most 64 MiB in MooseFS). Each chunk is stored on several servers according to a **replication goal** or an erasure-coding scheme. Writes are usually pipelined through the replicas, and a version number per chunk lets the metadata service detect stale copies.

## Re-replication

Servers send heartbeats. When one disappears, the metadata service marks its chunks under-replicated and schedules copies from surviving replicas, prioritizing chunks with the fewest copies left and throttling to avoid swamping the network. Rejoining servers report their chunks; extra or stale copies are deleted. Background checksum scrubbing finds silent corruption and treats it the same way ([[data-corruption-debugging|Data Corruption Debugging]], [[quorums-and-anti-entropy|Quorums and Anti-Entropy]]).

## Two examples

**MooseFS**: a master server keeps all metadata in RAM (about 300–350 bytes per file or directory) and logs every change to disk; metaloggers store the changelogs and metadata file; chunkservers store chunks of up to 64 MiB; clients mount via FUSE. Each file or directory has a goal (copy count) and the master re-replicates to meet it.

**SeaweedFS**: inspired by the Haystack photo-storage paper, it stores many small files inside large **volumes**, so a read needs one disk seek. **Master servers** (one, or a Raft group of three) track only volumes, not files; **volume servers** store needles; an optional **filer** adds directories and a FUSE mount, with metadata in a pluggable store. Replication is set per volume, such as `001` (replicate once on the same rack) or `010` (replicate once on a different rack in the same data center).

| | Metadata scale limit | Small files |
|---|---|---|
| GFS / MooseFS style | RAM of master | Costly (per-file metadata) |
| SeaweedFS style | Masters track volumes only | Cheap (packed into volumes) |

> [!important]
> Keep the metadata path small and consistent, keep the data path wide, and design re-replication priority and throttling before the first disk dies.

## Sources

- [The Google File System (SOSP 2003)](https://research.google/pubs/the-google-file-system/)
- [MooseFS man pages](https://moosefs.com/manpages/)
- [MooseFS master server requirements](https://moosefs.com/blog/master-servers-requirements/)
- [MooseFS repository](https://github.com/moosefs/moosefs)
- [SeaweedFS wiki](https://github.com/seaweedfs/seaweedfs/wiki)
- [Finding a needle in Haystack (OSDI 2010)](https://www.usenix.org/conference/osdi10/finding-needle-haystack-facebooks-photo-storage)
- [SeaweedFS replication](https://github.com/seaweedfs/seaweedfs/wiki/Replication)
