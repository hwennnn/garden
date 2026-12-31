---
title: Crawl Frontier and Scheduling
description: Separating URL priority from host politeness in Mercator's two-stage frontier, scheduling recrawls for freshness, and stopping spider traps.
tags: [web-crawling, distributed-systems]
date: 2026-12-24
---

The **URL frontier** is the queue and scheduler at the heart of a web crawler. Given millions of discovered links waiting to be downloaded, it decides *which* URL to fetch next so you prioritize important, fast-changing pages while never hitting one website too fast.

**Concrete example.** Suppose your crawler discovers 10,000 new links on a major news site and 5 links on a small documentation site. A naive queue would either hammer the news site with 10,000 requests in a row or sit idle waiting for the news site's politeness timer; a proper frontier spaces out requests per host while keeping workers busy across thousands of other hosts.

## Separating priority from politeness

A single priority queue fails because a high-value domain (like a major news site) fills the top of the queue, causing workers to either violate politeness or stall waiting on one host.

**Mercator** solves this by splitting the frontier into two stages:

```mermaid
flowchart LR
  In[Incoming URLs] --> Pri[Prioritizer]
  Pri --> F1[Front Queue 1: High]
  Pri --> F2[Front Queue 2: Med]
  Pri --> F3[Front Queue K: Low]
  F1 & F2 & F3 --> Bias[Biased Selector]
  Bias --> Router[Host-to-Queue Router]
  Router --> B1[Back Queue: host A]
  Router --> B2[Back Queue: host B]
  B1 & B2 --> Heap[Min-Heap by next_fetch_time]
  Heap --> W[Fetch Worker]
```

- **Front-end queues** ($F_1 \dots F_K$) handle **priority**. A prioritizer assigns each URL to a bucket based on signals like PageRank, in-link count, sitemap priority, or change frequency. A biased selector pulls from higher-priority queues more often while still giving lower queues some turns so they never starve.
- **Back-end queues** ($B_1 \dots B_M$) handle **politeness**. Each back-end queue holds URLs for exactly one host. A min-heap tracks the earliest `next_fetch_time` across all back-end queues. When a worker finishes a URL from $B_i$, it pushes $B_i$ back into the heap with a new timestamp; if $B_i$ is empty, it pulls from the front-end queues until it refills $B_i$.

## Recrawl freshness and conditional GET

Web pages change at wildly different rates: a homepage updates every few minutes, while a documentation page may stay unchanged for a year.

Track each URL's observed change history and estimate its change rate $\lambda$ (often modeled as a Poisson process). Recrawl pages with higher $\lambda$ and higher query importance more often, and back off when consecutive fetches return identical content hashes.

Use **conditional HTTP requests** (`If-None-Match` with `ETag`, and `If-Modified-Since` with `Last-Modified`) on recrawls. A `304 Not Modified` response saves bandwidth and skips downstream parsing and re-indexing.

## Coverage efficiency and spider traps

A **spider trap** is a site that generates infinite URLs: calendar widgets (`/events/2099/04/17`), faceted search filters in any parameter order, or session IDs embedded in paths. Without guardrails, one trap can fill your entire frontier.

Defend coverage with three controls:

1. **Per-host crawl budgets**: cap how many URLs a domain can enqueue or fetch per cycle based on its authority. **IRLbot** uses **BEAST** (Budget Enforcement with Anti-Spam Tactics), which allocates each domain a crawl budget proportional to its in-degree from distinct domains so link farms and traps cannot crowd out the rest of the web.
2. **URL depth and pattern limits**: reject paths with repeating segments (e.g., `/a/b/a/b/a/b`), overly long URLs (> 2,048 bytes), or too many query parameters.
3. **Soft-404 and duplicate-template detection**: if a host returns near-identical content across dozens of distinct URLs, lower its priority or pause it.

| Problem | Signal | Control |
|---|---|---|
| High-value host stalls workers | Queue dominated by one domain | Two-stage front/back frontier |
| Wasted recrawl bandwidth | Identical content hashes | Adaptive $\lambda$ schedule + `ETag` / `304` |
| Infinite calendar or facet URLs | Repeating path segments, huge host queue | Per-host budget (BEAST) + URL pattern caps |

> [!important]
> Priority and politeness are separate axes. Putting them in one queue forces you to choose between crawling important pages and being polite; splitting them into front-end and back-end queues gives you both.

Related: [[distributed-crawler-architecture|Distributed Crawler Architecture]], [[politeness-and-robots-txt|Politeness and robots.txt]], [[url-canonicalization-and-dedup|URL Canonicalization and Deduplication]].

## Sources

- [Mercator: A Scalable, Extensible Web Crawler (Heydon & Najork, 1999)](https://research.google/pubs/mercator-a-scalable-extensible-web-crawler/)
- [IRLbot: Scaling to 6 Billion Pages and Beyond (Lee et al., WWW 2008)](https://dl.acm.org/doi/10.1145/1367497.1367556)
