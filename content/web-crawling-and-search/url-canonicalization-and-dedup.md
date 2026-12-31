---
title: URL Canonicalization and Deduplication
description: Turning many URL variants into one canonical key, handling redirects and rel="canonical", and checking billions of seen URLs without running out of RAM.
tags: [web-crawling, data-pipelines]
date: 2026-12-24
---

**URL canonicalization** converts different URLs that point to the exact same webpage into one standard (**canonical**) string before you queue, download, or index them. Without it, a crawler wastes a huge share of its bandwidth downloading the same article ten times under different tracking parameters or capitalization.

**Concrete example.** `http://Example.com:80/blog/post/?utm_source=x#comments` and `https://example.com/blog/post` usually serve the exact same article. Canonicalizing both to `https://example.com/blog/post` lets your crawler recognize immediately that it already downloaded the page.

## Why duplicate URLs happen

A single page routinely appears under many URLs:

- **Protocol and host variants**: `http://Example.com:80/` vs `https://example.com/` vs `https://www.example.com/`.
- **Path quirks**: trailing slashes, dot-segments (`/a/b/../c`), and inconsistent percent-encoding (`%7e` vs `~`).
- **Query noise**: tracking parameters (`utm_source`, `fbclid`, `gclid`), session IDs, or parameters in different orders (`?b=2&a=1` vs `?a=1&b=2`).
- **Fragments**: `#section-2` is client-side only and never sent to the server.

## Normalization pipeline

Apply deterministic, safe rules before checking the URL-seen store:

```python
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

DROP_PARAMS = {"utm_source", "utm_medium", "utm_campaign", "fbclid", "gclid"}

def canonicalize_url(raw: str) -> str:
    p = urlsplit(raw.strip())
    scheme = p.scheme.lower()
    host = (p.hostname or "").lower()
    port = "" if (scheme, p.port) in {("http", 80), ("https", 443), (scheme, None)} else f":{p.port}"
    path = p.path or "/"
    params = sorted((k, v) for k, v in parse_qsl(p.query, keep_blank_values=True) if k not in DROP_PARAMS)
    return urlunsplit((scheme, f"{host}{port}", path, urlencode(params), ""))
```

Be careful with rules that change meaning on some servers: path case is case-sensitive on Linux servers (`/Docs` and `/docs` can differ), and stripping trailing slashes can trigger redirect loops if the server expects one.

## Redirects and `rel="canonical"`

Static normalization only catches syntax duplicates. After fetching, two HTTP/HTML signals tell you the real canonical URL:

1. **HTTP redirects (301/308/302)**: follow redirect chains up to a small cap (e.g., 5 hops), mark both the original and final URL as seen, and store the content under the final URL.
2. **`<link rel="canonical" href="...">`** (or the `Link: <...>; rel="canonical"` HTTP header): as documented in [Google Search Central's canonicalization guide](https://developers.google.com/search/docs/crawling-indexing/canonicalization), sites use this to nominate one representative URL across mobile/desktop, regional, or filtered variants. Treat it as a strong hint, not blind truth: verify that the target returns HTTP 200 and has similar content before merging.

## Scaling URL-seen deduplication

Checking whether a URL has already been seen happens on every extracted link — often 20 to 50 times more often than actual HTTP fetches.

| Structure | Memory for 1B URLs | False positives? | Best fit |
|---|---|---|---|
| In-memory hash set (64-bit hash) | ~12–16 GB (with load factor) | Negligible ($\approx 2^{-64}$ collision) | Up to a few hundred million URLs |
| Bloom filter (1% FP rate) | ~1.2 GB (~9.6 bits/key) | Yes (1% new URLs wrongly skipped) | Fast RAM pre-filter |
| Mercator LRU cache + sorted disk log | Fixed RAM (e.g., 2–8 GB) | No | Multi-billion URLs with batch merges |
| IRLbot DRUM (bucketed disk merge) | $O(1)$ RAM buffer | No | Billions of URLs on modest hardware |

Pair URL deduplication with **exact content hashing** (SHA-256 of the normalized response body) after fetch. If two different canonical URLs produce the exact same body hash, index only one copy and record the alias. For pages that differ only by timestamps or ads, see [[crawl-data-pipelines-and-near-dedup|Crawl Data Pipelines and Near-Duplicate Detection]].

> [!important]
> Strip fragments and tracking query parameters before the URL-seen check, not after. Otherwise every link with a new `utm_source` slips past deduplication and triggers a redundant fetch.

Related: [[crawl-frontier-and-scheduling|Crawl Frontier and Scheduling]], [[crawl-data-pipelines-and-near-dedup|Crawl Data Pipelines and Near-Duplicate Detection]].

## Sources

- [What is URL Canonicalization (Google Search Central)](https://developers.google.com/search/docs/crawling-indexing/canonicalization)
- [How to Specify a Canonical with rel="canonical" (Google Search Central)](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Mercator: A Scalable, Extensible Web Crawler (Heydon & Najork, 1999)](https://research.google/pubs/mercator-a-scalable-extensible-web-crawler/)
- [IRLbot: Scaling to 6 Billion Pages and Beyond (Lee et al., WWW 2008)](https://dl.acm.org/doi/10.1145/1367497.1367556)
