---
title: Web Crawling, Scraping and Search Roadmap
description: "A zero-to-advanced study path and 7-project ladder for building distributed web crawlers, data pipelines, and keyword, vector, and hybrid search engines."
tags: [roadmap, web-crawling, search]
date: 2026-12-24
---

A **web crawler** discovers and downloads pages from the public web, and a **search engine** turns those pages into indexes you can query in tens of milliseconds.

This roadmap starts from basic networking and operating systems (Stage 0) and walks you through seven hands-on projects—from a single-site scraper up to a hybrid keyword-and-vector search engine. Work through the stages in order: each stage pairs wiki pages with a project that extends the one before.

```mermaid
flowchart TD
  S0[Stage 0: Networking & OS Prerequisites] --> S1[Stage 1: Single-Site Scraper]
  S1 --> S2[Stage 2: Polite Multi-Domain Crawler]
  S2 --> S3[Stage 3: JS Rendering with CDP]
  S3 --> S4[Stage 4: Distributed Frontier & Pipeline]
  S4 --> S5[Stage 5: BM25 Search Engine]
  S5 --> S6[Stage 6: Billion-Scale Vector Index]
  S6 --> S7[Stage 7: Hybrid Search & Reranking]
```

Related roadmaps: [[paths/backend-engineering|Backend Engineering]], [[paths/databases-and-storage|Databases and Storage]], [[paths/infrastructure-and-platform|Infrastructure and Platform]], [[paths/ml-and-ai-infra|ML and AI Infra]].

## Stage 0: Prerequisites

**What to learn:** How an HTTP request travels over **TCP** (reliable byte stream) and **TLS** (encryption), how **DNS** turns a domain name into an IP address, and why event loops handle thousands of concurrent network connections better than one OS thread per request.

- [ ] [[os-networking/tcp-and-udp|TCP and UDP]]: sockets, handshakes, and timeouts under every HTTP fetch
- [ ] [[os-networking/http-versions|HTTP Versions]]: connection reuse in HTTP/1.1, multiplexing in HTTP/2, and QUIC
- [ ] [[os-networking/request-path|Request Path]]: DNS resolution, TLS, proxies, and HTTP status codes (200, 301, 404, 429, 503)
- [ ] [[os-networking/processes-and-threads|Processes and Threads]]: threads vs async event loops for I/O-bound workloads

**Hands-on exercise:** Fetch 20 URLs with `curl -v` and then with an async HTTP client (such as Python `httpx` or `aiohttp`), logging DNS lookup time, status code, redirect chain, and response headers.

**You're done when:** You can explain what happens during a 301 redirect, a 429 rate-limit response, and a read timeout, and your async script fetches 20 pages in parallel faster than sequentially.

## Stage 1: Single-site scraping and URL canonicalization

**What to learn:** How URLs are structured, why many different URLs point to the exact same page, and how to normalize links before you store or fetch them.

- [ ] [[web-crawling-and-search/url-canonicalization-and-dedup|URL Canonicalization and Deduplication]]: normalizing links, stripping tracking parameters, and following `rel="canonical"`

**Hands-on project — Single-site scraper:** Build an async Python scraper that starts from one seed URL on a single documentation site, canonicalizes discovered links, skips fragments and tracking parameters, obeys a fixed 1-request/sec delay, enforces connect/read timeouts, and writes clean title + text JSONL to disk.

**You're done when:** Running the scraper twice on a 200-page site produces zero duplicate canonical URLs, handles HTTP 301/404/timeout responses without crashing, and finishes with bounded memory.

## Stage 2: Polite multi-domain crawling

**What to learn:** **RFC 9309** (the standard specification for `robots.txt`) parsing and error semantics, per-host rate limiting across thousands of domains, async DNS caching, and Mercator's two-stage frontier.

- [ ] [[web-crawling-and-search/politeness-and-robots-txt|Politeness and robots.txt]]: longest-match rules, 500 KiB limit, 24-hour cache, and 4xx vs 5xx handling
- [ ] [[web-crawling-and-search/crawl-frontier-and-scheduling|Crawl Frontier and Scheduling]]: front-end priority queues, back-end per-host min-heap, recrawl freshness, and spider-trap limits

**Hands-on project — Polite multi-domain crawler:** Extend Stage 1 to crawl 100+ domains concurrently. Add an RFC 9309 `robots.txt` cache (treating 5xx as disallow), a per-host min-heap with adaptive delay ($k \times t_{\text{resp}}$), conditional GET (`ETag`/`304`) for recrawls, and a URL-depth/pattern cap that blocks calendar traps.

**You're done when:** Your crawler sustains 50+ pages/s across 100+ hosts while never exceeding 1 in-flight request per host, passes unit tests for RFC 9309 longest-match and 4xx/5xx cases, and stays polite under simulated `429 Retry-After` responses.

## Stage 3: Dynamic pages, Playwright, and CDP

**What to learn:** Detecting JS-rendered pages cheaply, isolating browser sessions with Playwright browser contexts, blocking heavy assets via network interception and **CDP** (Chrome DevTools Protocol, the low-level protocol that controls Chromium), and routing each site adaptively while staying responsible.

- [ ] [[web-crawling-and-search/js-rendering-with-playwright-and-cdp|JS Rendering with Playwright and CDP]] (and [[ai-infra/browser-agents|Browser Agents]] for interactive agent perception and action verification): static-first detection, `page.route`, CDP `Network.setBlockedURLs`, and pool sizing
- [ ] [[web-crawling-and-search/adaptive-crawling-and-anti-bot|Adaptive Crawling and Anti-Bot Systems]]: bot-defense signals, responsible identification and backoff, and per-host tier routing
- [ ] [[system-design/untrusted-code-sandbox|Untrusted Code Sandbox]]: isolating headless browsers from host resources and metadata endpoints

**Hands-on project — JS-rendering adaptive crawler:** Add a Playwright/CDP worker pool behind a static-first detector. Fetch with plain HTTP first; escalate to Chromium only when static text fails your check, aborting images, fonts, and media via CDP. Cache the winning tier per host and open a circuit breaker on sustained `403` responses.

**You're done when:** Static pages never touch Chromium, a client-rendered SPA extracts its full DOM text in under 3 seconds with images/fonts blocked, and RSS/memory stays flat across 500 rendered pages.

## Stage 4: Distributed crawling, data pipelines, and systems performance

**What to learn:** Capacity math for 100M+ pages/day, host-hash sharding, disk-backed URL-seen structures (Mercator and IRLbot DRUM), WARC archival, SimHash/MinHash near-duplicate detection, and zero-copy Rust/C++ optimization.

- [ ] [[web-crawling-and-search/distributed-crawler-architecture|Distributed Crawler Architecture]]: 100M pages/day math, host-hash sharding, Mercator vs IRLbot DRUM, and checkpointing
- [ ] [[distributed-systems/partitioning|Partitioning]]: consistent hashing and rebalancing partitions
- [ ] [[web-crawling-and-search/crawl-data-pipelines-and-near-dedup|Crawl Data Pipelines and Near-Duplicate Detection]]: WARC/WAT/WET archives, text extraction, MinHash, and 64-bit SimHash
- [ ] [[web-crawling-and-search/high-throughput-crawl-and-index-systems|High-Throughput Crawl and Index Systems]]: bounded async I/O, zero-copy parsing, SoA layout, and profiling in Rust/C++
- [ ] [[os-networking/virtual-memory|Virtual Memory]]: `mmap` and the OS page cache
- [ ] [[os-networking/linux-tools|Linux Tools]]: profiling CPU and memory with `perf` and system counters

**Hands-on project — Distributed crawler and dedup pipeline:** Split your crawler into 2+ host-sharded worker processes that forward cross-host links over a queue, write raw responses to gzipped WARC files, and run a Rust or Python pipeline that extracts text and drops near-duplicates within Hamming distance $\le 3$ using 64-bit SimHash and 4 prefix tables.

**You're done when:** Killing and restarting one worker resumes from a checkpoint without losing unvisited hosts, no host is fetched by two workers, and your SimHash stage flags boilerplate-edited copies of the same article in <1 ms per document.

## Stage 5: Keyword search at scale

**What to learn:** Inverted index segments, FST dictionaries, delta + BitPacking compression, BM25 scoring, exact top-$k$ skipping with WAND / Block-Max WAND, and document-partitioned sharding.

- [ ] [[web-crawling-and-search/keyword-search-and-bm25|Keyword Search and BM25]]: inverted indexes, BM25 math, posting compression, Block-Max WAND, and sharding
- [ ] [[system-design/code-search|Code Search]]: trigram indexes for substring and regex search
- [ ] [[databases/database-indexes|Database Indexes]]: B-trees vs inverted and LSM-style structures

**Hands-on project — Mini BM25 search engine:** Build an inverted index (in Rust or Python) over 100k+ crawled pages with delta-encoded posting lists, BM25 scoring ($k_1 = 1.2, b = 0.75$), and Block-Max WAND over 128-doc blocks. Add a scatter-gather coordinator across 2 shards.

**You're done when:** Block-Max WAND returns the exact same top-10 doc IDs and scores as exhaustive BM25 scoring on 1,000 test queries while touching at least 3x fewer postings and serving p95 latency under 20 ms.

## Stage 6: Billion-scale vector search

**What to learn:** Memory math for 1B embeddings, HNSW graph parameters, IVF-PQ compression and SSD reranking, DiskANN, and pre/post/inline metadata filtering.

- [ ] [[web-crawling-and-search/billion-scale-vector-search|Billion-Scale Vector Search]]: 1B memory math, HNSW, IVF-PQ, SQ8/RaBitQ, DiskANN, and filtered search
- [ ] [[agent-infra-engineering/agent-infra-ecosystem|Agent Infra Ecosystem]]: where FAISS and vector engines sit in a broader platform

**Hands-on project — Vector index benchmark:** Embed 100k–1M crawled passages (e.g., 384 or 768 dims) and index them in FAISS using `Flat` (exact ground truth), `HNSW32`, and `IVF4096,PQ64` with exact reranking. Measure RAM footprint, build time, p95 query latency, and Recall@10 across `efSearch` and `nprobe` settings, including a selective metadata filter.

**You're done when:** You can plot the Recall@10 vs p95 latency curve for HNSW and IVF-PQ, hit >92% Recall@10 in under 25 ms, and extrapolate your measured bytes/vector to a 1B-vector hardware budget.

## Stage 7: Hybrid search, reranking, and evaluation

**What to learn:** Fusing BM25 and dense vectors with Reciprocal Rank Fusion, refining top candidates with cross-encoder rerankers, grounding answers on retrieved passages, and measuring retrieval quality separately from generation.

- [ ] [[web-crawling-and-search/hybrid-search-and-reranking|Hybrid Search and Reranking]]: RRF ($k = 60$), bi-encoder vs cross-encoder trade-offs, and web search benchmarks
- [ ] [[ai-infra/retrieval-and-grounding|Retrieval and Grounding]]: separating retrieval metrics (Hit@k, Recall@k) from answer faithfulness and citation checks

**Hands-on project — Hybrid search engine with eval harness:** Wire your Stage 5 BM25 engine and Stage 6 vector index behind a single API that runs both in parallel, fuses the top 100 from each with RRF ($k = 60$), and reranks the top 30 with a cross-encoder. Build a 100-query golden set mixing exact-ID queries and paraphrase queries, and report Recall@20, nDCG@10, and p95 latency for BM25-only, vector-only, RRF, and RRF + reranker.

**You're done when:** Hybrid RRF + reranker beats both BM25-only and vector-only on nDCG@10 across your mixed query set while staying under 100 ms p95 end-to-end.
