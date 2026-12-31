---
title: Adaptive Crawling and Anti-Bot Systems
description: How websites detect automated traffic, responsible crawling practices, and how an adaptive crawler picks the cheapest valid strategy for any site.
tags: [web-crawling, distributed-systems]
date: 2026-12-24
---

An **adaptive crawler** automatically picks the cheapest valid way to fetch each website—structured feeds or sitemaps first, plain HTTP second, and a headless browser only when JavaScript is required—while respecting site rules and backing off whenever a host asks it to slow down.

**Concrete example.** If a news site publishes an XML sitemap and serves static HTML, opening a headless browser for every article wastes 100× more CPU and RAM than needed. An adaptive crawler remembers per domain which strategy works cleanly and immediately throttles down when a site or **CDN** (content delivery network) returns HTTP `429`.

## How anti-bot systems work

Websites and CDNs defend against abusive traffic with layered signals rather than a single check:

- **Rate and burst limits**: counting requests per IP, subnet, or session over sliding windows and returning HTTP `429` or `503`.
- **IP reputation and ASN checks**: flagging known datacenter ranges or IPs with a history of scraping abuse.
- **Transport fingerprints**: checking TLS handshake parameters (cipher suites, extensions, ALPN — often summarized as JA3/JA4) and HTTP/2 frame order against the claimed `User-Agent`.
- **Browser and JS challenges**: running a small script to check DOM APIs, WebGL/canvas properties, or proof-of-work tokens before issuing a short-lived cookie.
- **Behavioral signals**: looking at request cadence, missing static assets, or impossible navigation speeds.

## Responsible crawling practice

Good crawlers work with site owners instead of fighting defenses:

1. **Identify yourself honestly**: set a clear `User-Agent` with a bot name and a contact URL or email so operators can reach you or allowlist you.
2. **Obey `robots.txt` and meta tags**: follow [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.txt) rules, `noindex`/`nofollow` directives, and site Terms of Service.
3. **Prefer official data channels**: check `sitemap.xml`, RSS/Atom feeds, and public APIs before scraping HTML. They are cleaner, faster, and cheaper for both sides.
4. **Honor backoff signals**: respect `Retry-After`, slow down on `429`/`503`, and trip a per-host circuit breaker when a site returns sustained `403` or challenge pages rather than hammering it.

## Designing an adaptive "any-site" crawler

A single static strategy wastes money on simple sites or fails on modern apps. Maintain a **per-host profile** (cached in Redis or a local KV store with a TTL) that records which fetcher tier works for each domain:

```mermaid
flowchart TD
  URL[URL for host H] --> Prof{Host profile cached?}
  Prof -->|yes| Tier[Use recorded tier]
  Prof -->|no| T0[Tier 0: Sitemap / Feed / API]
  T0 -->|not available| T1[Tier 1: Async HTTP/2]
  T1 -->|static content ok| Save1[Save Tier 1]
  T1 -->|empty JS shell| T2[Tier 2: Playwright / CDP]
  T2 -->|DOM ok| Save2[Save Tier 2]
  T1 & T2 -->|429 / 503| Backoff[Exponential backoff + reduce host QPS]
  T1 & T2 -->|sustained 403 / block| Trip[Open circuit breaker, skip host]
```

| Tier | Cost per 1,000 pages | When to use |
|---|---|---|
| Tier 0: Sitemap / RSS / API | Lowest | Structured listings, discovery, and change timestamps |
| Tier 1: Async HTTP/2 | ~$0.001–$0.01 compute | Server-rendered HTML, docs, blogs, static sites |
| Tier 2: Playwright / CDP | ~100x Tier 1 | Client-rendered SPAs that fail the static text check |
| Circuit breaker | Zero | Hosts returning persistent `403`, `robots.txt` disallow, or challenge walls |

Re-probe hosts periodically (e.g., once a week) because sites migrate between static rendering and SPAs, and track per-tier success rates, median latency, and extracted text length to catch silent regressions.

> [!important]
> When a host returns persistent `403` or a bot challenge wall, treat it as a stop signal and open a circuit breaker. Retrying aggressively turns a polite crawler into a denial-of-service incident.

Related: [[politeness-and-robots-txt|Politeness and robots.txt]], [[js-rendering-with-playwright-and-cdp|JS Rendering with Playwright and CDP]].

## Sources

- [RFC 9309: Robots Exclusion Protocol (IETF, 2022)](https://www.rfc-editor.org/rfc/rfc9309.txt)
- [Playwright Network Interception Documentation](https://playwright.dev/docs/network)
