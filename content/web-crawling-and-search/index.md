---
title: Web Crawling and Search
description: How large-scale crawlers fetch the web politely, clean and deduplicate pages, and serve keyword, vector, and hybrid search in milliseconds.
tags: [web-crawling, search, hub]
date: 2026-12-24
---

Web crawling and search turn the messy, constantly changing public web into structured indexes you can query in tens of milliseconds. A **crawler** discovers and downloads pages without overloading websites, a **data pipeline** cleans and removes duplicates from the raw HTML, and a **search engine** ranks matches by exact words, semantic meaning, or both.

**Concrete example.** To answer a query like "PostgreSQL vacuum freeze," a crawler first downloads documentation and blog posts politely, a pipeline strips navigation menus and drops near-identical copies, and a search engine combines an inverted index (for exact words) with a vector index (for related concepts) to return the best ten pages in under 100 ms. If you are starting from scratch, follow the [[paths/web-crawling-and-search|Web Crawling, Scraping and Search Roadmap]] from Stage 0.

```mermaid
flowchart LR
  F[URL Frontier] --> Fetch[HTTP and Browser Fetchers]
  Fetch --> Pipe[Parse, Extract, Near-Dedup]
  Pipe --> Store[WARC Archive]
  Pipe --> KW[Inverted Index and BM25]
  Pipe --> Vec[Vector Index: HNSW / IVF-PQ]
  KW --> Hyb[Hybrid Fusion and Reranking]
  Vec --> Hyb
```

If you want a step-by-step study order with hands-on projects from a single-site scraper up to a hybrid search engine, start with the [[paths/web-crawling-and-search|Web Crawling, Scraping and Search Roadmap]].

## Crawling at scale

Fetching 100 million pages a day is mostly a scheduling and politeness problem, not a raw HTTP problem. These pages cover how distributed crawlers coordinate across thousands of domains and decide when a page needs a real browser.

- [[distributed-crawler-architecture|Distributed Crawler Architecture]]: capacity math for 100M+ pages/day, Mercator and IRLbot designs, host sharding, and checkpointing.
- [[politeness-and-robots-txt|Politeness and robots.txt]]: RFC 9309 rules, per-host rate limits, DNS caching, and safe error handling.
- [[crawl-frontier-and-scheduling|Crawl Frontier and Scheduling]]: separating priority from politeness, recrawl freshness, spider traps, and per-host budgets.
- [[url-canonicalization-and-dedup|URL Canonicalization and Deduplication]]: normalizing URLs, following `rel="canonical"`, and scaling URL-seen checks beyond RAM.
- [[js-rendering-with-playwright-and-cdp|JS Rendering with Playwright and CDP]]: detecting dynamic pages, blocking heavy assets, and pooling browser contexts.
- [[adaptive-crawling-and-anti-bot|Adaptive Crawling and Anti-Bot Systems]]: how bot defenses work, responsible crawling rules, and routing each site to the cheapest valid fetcher.

## Data pipelines and performance

Raw HTML is noisy, repetitive, and expensive to parse. These pages explain how crawl pipelines clean documents, drop near-duplicates, and keep CPU and memory use low.

- [[crawl-data-pipelines-and-near-dedup|Crawl Data Pipelines and Near-Duplicate Detection]]: WARC/WAT/WET archives, text extraction, MinHash, and SimHash.
- [[high-throughput-crawl-and-index-systems|High-Throughput Crawl and Index Systems]]: async I/O, zero-copy parsing, memory layout, and profile-first optimization in Rust and C++.

## Search and retrieval

Once documents are clean, you have to find the best matches fast across millions or billions of items. These pages cover keyword, vector, and hybrid search.

- [[keyword-search-and-bm25|Keyword Search and BM25]]: inverted indexes, BM25 scoring, posting-list compression, Block-Max WAND, and sharding.
- [[billion-scale-vector-search|Billion-Scale Vector Search]]: memory math for 1B vectors, HNSW, IVF-PQ, quantization, DiskANN, and filtered search.
- [[hybrid-search-and-reranking|Hybrid Search and Reranking]]: combining keyword and vector lists with Reciprocal Rank Fusion, cross-encoder rerankers, and retrieval evaluation.
- [[garden-mcp-search|Garden MCP Search with FTS5 and In-Memory Embeddings]] shows why two searches disagree about which note answers a bug report.

## Key trade-offs

- **Static HTTP vs headless browser**: static HTTP fetches cost microseconds of CPU and kilobytes of RAM; a browser tab costs tens of megabytes and seconds of wall time. Render JS only when the static HTML lacks the content.
- **Exact vs approximate deduplication**: cryptographic hashes catch identical copies cheaply; SimHash and MinHash catch boilerplate-shifted near-duplicates with a small false-positive rate.
- **RAM vs recall in vector search**: uncompressed HNSW gives top recall and low latency but needs terabytes of RAM at 1B vectors; IVF-PQ or DiskANN fits on far less RAM by trading recall or SSD IOPS.
