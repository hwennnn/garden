---
title: Distributed Crawler Architecture
description: Capacity math for 100M+ pages per day, Mercator and IRLbot designs, host-hash sharding, and crash recovery.
tags: [web-crawling, distributed-systems]
date: 2026-12-24
---

A **distributed web crawler** spreads URL discovery, downloading (fetching), and HTML parsing across many coordinated machines so you can collect hundreds of millions of pages a day without overloading any single website.

**Concrete example.** A single laptop script fetching 10 pages per second would take more than 115 days to download 100 million pages. To finish 100 million pages every 24 hours, you must sustain over 1,150 pages per second—which means splitting domains across worker machines (**sharding**) and saving progress so a crashed machine does not restart from zero.

## Back-of-the-envelope math for 100M pages/day

Start with the numbers before picking machines:

| Metric | Calculation | Result |
|---|---|---|
| Average fetch rate | $10^8 \text{ pages} / 86{,}400 \text{ s}$ | ~1,157 pages/s |
| Peak fetch rate (3x) | $1{,}157 \times 3$ | ~3,500 pages/s |
| Average payload | 100 KB HTML (uncompressed) | 115.7 MB/s (~926 Mbps) |
| Peak bandwidth (3x) | $926 \text{ Mbps} \times 3$ | ~2.8 Gbps |
| Raw daily storage | $10^8 \times 100 \text{ KB}$ (uncompressed) | 10 TB/day (~2.5 TB/day gzipped) |
| 30-day archive (gzipped) | $2.5 \text{ TB} \times 30$ | ~75 TB/month |

Network bandwidth is modest compared to state. The real bottleneck is tracking billions of seen URLs, caching DNS and `robots.txt`, and respecting per-host politeness across millions of domains.

## Core components

The classic **Mercator** design (Heydon and Najork, 1999) splits a crawler into clean stages that scale independently:

```mermaid
flowchart LR
  F[URL Frontier] --> W[Worker Fetchers]
  W --> DNS[Local DNS Cache]
  W --> Parse[HTML Parser & Link Extractor]
  Parse --> Dup[Content & URL-Seen Filter]
  Dup -->|new URLs| Router[Host-Hash Router]
  Router --> F
  Parse --> Store[WARC Storage]
```

1. **URL frontier**: holds unvisited URLs ordered by priority and per-host politeness timers.
2. **Fetchers**: async HTTP workers that pull ready URLs, resolve DNS through a local cache, check `robots.txt`, and download bytes with strict connect and read timeouts.
3. **Parser and extractor**: parses HTML, extracts text and outgoing links, and normalizes URLs.
4. **URL-seen filter**: drops URLs you already queued or fetched.
5. **Storage writer**: appends raw HTTP requests and responses to sequential archive files.

## Sharding by host hash

Assign every hostname to one crawler partition using `hash(host) % N`, or consistent hashing when adding nodes. Host-based sharding gives you two wins:

- **Local politeness**: one partition owns all requests to `example.com`, so per-host rate limits need no cross-node locks.
- **Local URL-seen checks**: every URL for `example.com` lands on the same partition, so you check duplicates locally.

When a worker parses a page on `a.com` and finds a link to `b.com`, it hashes `b.com` and forwards the URL in batches to `b.com`'s partition over a message queue or RPC.

## Scaling state beyond RAM: Mercator vs IRLbot

At 100M pages/day, you see billions of unique URLs within weeks. Storing 5 billion 8-byte URL hashes in a hash table needs 40 GB just for the hashes, plus table overhead.

- **Mercator** keeps a fixed-size LRU cache of popular URL hashes in RAM and flushes the full set to a sorted disk file, merging batches sequentially instead of doing random disk seeks.
- **IRLbot** (Lee et al., 2008) scales to 6 billion pages on a single server using **DRUM** (Disk Repository with Update Management). DRUM hashes incoming URLs into disk buckets, buffers them in RAM, and runs sequential merge-checks against on-disk buckets. That turns random disk I/O into sequential scans with $O(1)$ RAM.

## Checkpointing and failure recovery

A long crawl will lose machines. Write periodic checkpoints of the frontier queues and URL-seen disk segments to durable storage (such as object storage or replicated NVMe). On restart, replay only the short write-ahead log since the last checkpoint, and rely on the URL-seen filter to drop any URLs re-enqueued during recovery.

> [!important]
> Never shard a crawler by full URL hash. If URLs from the same host land on different nodes, you lose local politeness control and risk flooding small sites.

Related: [[politeness-and-robots-txt|Politeness and robots.txt]], [[crawl-frontier-and-scheduling|Crawl Frontier and Scheduling]], [[distributed-systems/partitioning|Partitioning]].

## Sources

- [Mercator: A Scalable, Extensible Web Crawler (Heydon & Najork, 1999)](https://research.google/pubs/mercator-a-scalable-extensible-web-crawler/)
- [IRLbot: Scaling to 6 Billion Pages and Beyond (Lee et al., WWW 2008)](https://dl.acm.org/doi/10.1145/1367497.1367556)
