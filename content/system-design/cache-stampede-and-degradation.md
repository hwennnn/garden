---
title: Cache Stampede and Degradation
description: Why many misses on one hot key can overload a backend, and how single-flight, stale serving, early refresh, bounded queues and graceful degradation keep it standing.
tags: [system-design]
date: 2026-10-26
---

A **cache stampede** happens when a popular cached value expires and many requests miss at once, so they all rebuild it from the backend at the same time. Say a page takes 3 seconds to build and gets 10 requests per second. When its cache entry expires, about 30 requests rebuild it together. Under heavy load that can overload the database so badly that no rebuild ever finishes.

```mermaid
flowchart LR
  R[Request] --> F{In cache?}
  F -- fresh --> OK[Return it]
  F -- expired --> S[Return the old value, one request refreshes]
  F -- missing --> W[Wait for the one rebuild already running]
  S --> Q[Bounded backend queue]
  W --> Q
  Q -- full --> D[Reject or degrade]
```

## Only one rebuild per key

- **Single-flight.** The first miss starts the rebuild. Later misses for the same key wait and share its result. Go's [singleflight](https://pkg.go.dev/golang.org/x/sync/singleflight) package does this inside one process.
- **Lock per key.** Across many servers, a miss tries to take a lock for the key and only the winner rebuilds. The others wait, return "not found", or serve a stale copy. The lock needs a timeout so a crashed rebuilder doesn't block everyone.
- **Serve stale while refreshing.** Keep the expired value a little longer and return it while one request fetches a new one. HTTP caches call this [stale-while-revalidate](https://www.rfc-editor.org/rfc/rfc5861).
- **Refresh early.** Each request may refresh the value a bit before it expires, with a chance that grows as expiry gets closer. Requests decide independently, so they don't all pile up at the same moment.

## Protecting the backend

A stampede is one way a traffic spike turns into a cascading failure, where an overloaded part slows down and drags others with it. The usual guards:

| Problem | Guard |
|---|---|
| Too many requests queued | Small, bounded queues. When full, reject early instead of waiting |
| Work nobody is waiting for | Deadlines, so the server drops a request once the caller has given up |
| Retries piling on | Retry with randomized exponential backoff (jitter) and a cap on retries |
| Cold cache after a restart | Ramp traffic up slowly so the cache warms first |

## Degrade instead of falling over

When overloaded, it's better to give a cheaper answer than no answer. A search service might search only the data already in memory, or use a faster but less accurate ranking. Decide ahead of time which parts are optional so they can be switched off first.

> [!important]
> Know whether your cache only makes things faster or actually holds up capacity. If the backend can't handle normal traffic with an empty cache, losing the cache means an outage, not just slow pages.

Related: [[redis|Redis]], [[rate-limiting|Rate Limiting]], [[semantic-caching|Semantic Caching]], [[cdn|CDN]], [[global-storage-and-caching|Global Storage and Caching]].

## Sources

- [Cache stampede (Wikipedia)](https://en.wikipedia.org/wiki/Cache_stampede)
- [Addressing Cascading Failures (Google SRE book)](https://sre.google/sre-book/addressing-cascading-failures/)
- [Go singleflight package](https://pkg.go.dev/golang.org/x/sync/singleflight)
- [RFC 5861: HTTP Cache-Control Extensions for Stale Content](https://www.rfc-editor.org/rfc/rfc5861)
