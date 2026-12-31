---
title: Politeness and robots.txt
description: How crawlers follow RFC 9309, enforce per-host rate limits across thousands of domains, and handle DNS and server errors safely.
tags: [web-crawling, distributed-systems]
date: 2026-12-24
---

**Crawler politeness** means never sending requests faster than a website's server can comfortably handle, and obeying the site's **`robots.txt`** file (a plain-text file at `https://example.com/robots.txt` that tells automated crawlers which paths they may or may not fetch). An impolite crawler gets IP-banned, knocks over small servers, and wastes its own bandwidth on HTTP `429` (Too Many Requests) and `503` (Service Unavailable) errors.

**Concrete example.** Even if you have 50 worker machines, you keep at most one request in flight to `smallblog.org` at a time and wait a short delay after each response—while fetching hundreds of *other* domains in parallel so your overall throughput stays high.

## RFC 9309: the Robots Exclusion Protocol

[RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.txt) (2022) standardizes `robots.txt` at `/robots.txt` on each scheme, host, and port:

- **Group matching**: match your crawler's `User-agent` product token against the most specific group; fall back to `User-agent: *` only if no specific group matches.
- **Longest match wins**: when both `Allow` and `Disallow` match a path, the rule with the longer path prefix wins. If tied in length, `Allow` wins.
- **Parsing limit**: crawlers MUST parse at least the first **500 KiB** of `robots.txt` and may ignore bytes beyond that limit.
- **Caching**: cache `robots.txt` using HTTP cache headers, and do not keep a cached copy for more than **24 hours** unless the file is unreachable.
- **Status codes matter**:
  - **4xx ("unavailable")**: treat as no restrictions; the crawler may fetch the site.
  - **5xx or network failure ("unreachable")**: treat as full disallow while unreachable; back off and retry rather than crawling blindly.

```mermaid
flowchart TD
  Req[Need to fetch host/path] --> Cache{robots.txt in cache?}
  Cache -->|hit| Match[Apply longest Allow/Disallow match]
  Cache -->|miss| Fetch[GET /robots.txt]
  Fetch -->|200 OK| Parse[Parse up to 500 KiB, cache <= 24h] --> Match
  Fetch -->|4xx| AllowAll[Treat as unavailable: allow]
  Fetch -->|5xx or timeout| Disallow[Treat as unreachable: back off]
```

## Per-host rate limiting across thousands of domains

A polite crawler limits two things per host: **concurrency** (usually 1 in-flight request per host, unless the host is huge) and **delay** between requests.

Instead of sleeping inside worker threads, track a `next_allowed_at` timestamp per host in a min-heap (as in Mercator's back-end queues):

1. Pop the host with the earliest `next_allowed_at <= now`.
2. Fetch one URL from that host and measure its response latency $t_{\text{resp}}$.
3. Set `next_allowed_at = now + max(min_delay, k * t_resp)` (Mercator used $k = 10$, so a slow server taking 500 ms gets a 5-second pause).
4. If the server returns `429 Too Many Requests` or `503 Service Unavailable`, honor the `Retry-After` header or apply exponential backoff with jitter.

This adaptive delay naturally slows down for overloaded small servers while keeping throughput high across thousands of fast domains.

## DNS caching and timeouts

Standard synchronous DNS lookups block threads and can become the slowest step in a crawler. At 1,000+ pages/s, run an async resolver with a local DNS cache (honoring TTLs up to a reasonable cap) and negative caching for `NXDOMAIN` hosts.

Always set three separate timeouts on every HTTP fetch: **DNS/connect timeout** (e.g., 5 s), **time-to-first-byte timeout** (e.g., 10 s), and **total transfer timeout + max body size** (e.g., 30 s and 10 MB). Without a body cap, a single infinite stream or 2 GB binary file can stall a worker pool.

> [!important]
> Never treat a `500` or `503` on `/robots.txt` the same as a `404`. Under RFC 9309, a 4xx means the site has no robots file, while a 5xx means the server is unhealthy and you must stop crawling it until it recovers.

Related: [[distributed-crawler-architecture|Distributed Crawler Architecture]], [[crawl-frontier-and-scheduling|Crawl Frontier and Scheduling]], [[os-networking/http-versions|HTTP Versions]].

## Sources

- [RFC 9309: Robots Exclusion Protocol (IETF, 2022)](https://www.rfc-editor.org/rfc/rfc9309.txt)
- [Mercator: A Scalable, Extensible Web Crawler (Heydon & Najork, 1999)](https://research.google/pubs/mercator-a-scalable-extensible-web-crawler/)
