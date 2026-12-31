---
title: Crawl Data Pipelines and Near-Duplicate Detection
description: Turning millions of raw HTTP responses per day into clean documents using WARC archives, text extraction, MinHash, and SimHash.
tags: [web-crawling, search, data-pipelines]
date: 2026-12-24
---

A **crawl data pipeline** turns millions of raw HTTP responses into clean, unique text documents ready for search indexing or model training. Storing raw bytes separately from extracted text lets you re-run a better parser later without re-downloading the web.

**Concrete example.** One wire-service news article is often republished on 40 local sites with different navigation bars and ads. Even though their URLs and raw HTML bytes differ, **near-duplicate detection** (using compact fingerprints like **MinHash** and **SimHash**) spots that 95% of the article text is identical so your search index stores it once instead of 40 times.

## From raw bytes to clean text: WARC, WAT, and WET

Large crawls such as [Common Crawl](https://commoncrawl.org/get-started) store data in three layered formats based on the **WARC** (Web ARChive) standard:

```mermaid
flowchart LR
  HTTP[Raw HTTP Fetch] --> WARC[WARC: raw request & response]
  WARC --> WAT[WAT: headers & link metadata]
  WARC --> Ext[Boilerplate Removal & Text Extraction]
  Ext --> WET[WET: plain extracted text]
  WET --> Filter[Language & Quality Filters]
  Filter --> Dedup[Exact + Near-Duplicate Filter]
  Dedup --> Idx[Search & Vector Indexers]
```

- **WARC**: sequential, gzip-compressed archive of full HTTP requests, headers, and response bodies (roughly 1 GB per file so object storage reads stay sequential).
- **WAT**: JSON metadata extracted from WARC records (HTTP headers, outgoing links, MIME types).
- **WET**: plain UTF-8 text after stripping HTML markup, scripts, navigation bars, and footers.

At 100M pages/day (~2.5 TB/day gzipped WARC), run extraction as a stateless batch or streaming stage over WARC segments so a buggy parser never corrupts raw crawl data.

## Why exact hashing is not enough

A SHA-256 hash catches byte-identical mirrors, but fails when two copies of the same article differ by a single ad, timestamp, or comment count. Studies of web crawls routinely find 20–40% near-duplicate pages. Indexing them wastes RAM and fills top search results with the same text.

## MinHash vs SimHash

Two classic algorithms turn a document into a compact fingerprint so similar documents collide:

- **MinHash** (Broder, 1997): split text into overlapping $k$-word **shingles**, hash every shingle with $h$ independent hash functions, and keep the minimum hash for each. The probability that two documents share the same minimum hash equals their **Jaccard similarity** $|A \cap B| / |A \cup B|$. Grouping signatures into **LSH bands** finds candidate pairs in sub-linear time.
- **SimHash** (Charikar, 2002; Manku et al., 2007): hash each weighted feature (word or shingle) to a 64-bit value, add its weight to bit positions with `1` and subtract for `0`, then take the sign of each of the 64 sums. Similar documents land within a small **Hamming distance** (Manku et al. showed $k = 3$ bits over 64-bit fingerprints works well across an 8-billion-page web corpus).

```python
import hashlib

def simhash64(tokens: list[str]) -> int:
    weights = [0] * 64
    for tok in tokens:
        h = int.from_bytes(hashlib.blake2b(tok.encode(), digest_size=8).digest(), "big")
        for i in range(64):
            weights[i] += 1 if (h >> i) & 1 else -1
    out = 0
    for i, w in enumerate(weights):
        if w > 0:
            out |= 1 << i
    return out
```

## Finding Hamming distance $\le 3$ at billion scale

Comparing a new 64-bit SimHash against 1 billion stored hashes by brute force is too slow. Manku et al. split each 64-bit fingerprint into $p$ blocks (for example, 4 blocks of 16 bits). By the pigeonhole principle, any two fingerprints differing in at most 3 bits must match **exactly** on at least one 16-bit block.

Keep 4 sorted tables (one per block rotation). At lookup time, probe all 4 tables by exact 16-bit prefix and check full Hamming distance only on the tiny handful of candidates. Storing 1B 64-bit fingerprints takes 8 GB per table (32 GB for 4 tables), easily fitting on one machine.

| Method | Similarity metric | Fingerprint size | Best fit |
|---|---|---|---|
| SHA-256 | Exact byte match | 32 bytes | Identical mirrors |
| SimHash (64-bit) | Cosine / weighted overlap | 8 bytes | Online crawl-time near-dedup at billion scale |
| MinHash + LSH | Jaccard on shingles | 128–512 bytes | Offline corpus dedup and partial-overlap detection |

> [!important]
> Always archive raw WARC bytes before running text extraction and deduplication. Extractors evolve fast; re-reading WARC files from object storage is orders of magnitude cheaper than re-crawling the web.

Related: [[url-canonicalization-and-dedup|URL Canonicalization and Deduplication]], [[high-throughput-crawl-and-index-systems|High-Throughput Crawl and Index Systems]], [[data-platforms/index|Data Platforms]].

## Sources

- [Common Crawl: Get Started (WARC, WAT, WET formats)](https://commoncrawl.org/get-started)
- [On the Resemblance and Containment of Documents (Broder, 1997)](https://dl.acm.org/doi/10.5555/829502.830043)
- [Similarity Estimation Techniques from Rounding Algorithms (Charikar, STOC 2002)](http://portal.acm.org/citation.cfm?doid=509907.509965)
- [Detecting Near-Duplicates for Web Crawling (Manku, Jain & Das Sarma, WWW 2007)](https://research.google/pubs/detecting-near-duplicates-for-web-crawling/)
