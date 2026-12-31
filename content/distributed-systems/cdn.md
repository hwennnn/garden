---
title: CDN
tags: [distributed-systems]
date: 2026-10-26
description: A CDN stores a response under a cache key for a freshness lifetime, and may reuse it briefly after that lifetime if the origin says so.
---

A **CDN** (content delivery network) is a shared cache that sits between your origin server and many clients. It stores a response once and hands the same copy to later requests, so the origin does less work and users get answers from a nearby edge.

The origin stays in charge. Its response headers decide what may be stored, under which key, and for how long. A cached copy is only a replaceable view of the origin.

```mermaid
flowchart LR
  C[Client] --> E[CDN edge]
  E -- hit: fresh copy --> C
  E -- miss or stale --> O[Origin]
  O -- response + Cache-Control --> E
```

## The cache key

The **cache key** is the name a stored response is filed under. On Cloudflare the default key is the full URL (scheme, host, path and query string) plus a few headers such as `Origin` and `x-forwarded-host`.

So two URLs that differ only in a query parameter are two different files. `/logo.jpg?utm_source=newsletter` does not reuse the cached `/logo.jpg`.

You can tune the key:

- **Add more** (selected headers, cookies, the host): one URL splits into many stored copies, and the hit rate can drop.
- **Ignore the query string**: URLs that differ only there share one copy.

Put a cookie or personalized header in the key only when different values must not share a body. A key that ignores a session cookie will serve one user's page to another.

## Fresh, stale, or never stored

`Cache-Control` sets how long a response stays fresh:

| Directive | What it means |
|---|---|
| `max-age=N` | Fresh until N seconds after the origin made it. `Age` says how much of that is already used. |
| `s-maxage=N` | Like `max-age`, but only for shared caches such as a CDN. |
| `stale-while-revalidate=N` | For N seconds after going stale, serve the old copy while fetching a new one in the background. |
| `stale-if-error=N` | For N seconds, serve the stale copy if the origin returns 500, 502, 503 or 504. |
| `must-revalidate` | Never serve stale. If the origin can't be reached, return 504 instead. |
| `no-cache` | May store, but must check with the origin before each reuse. |
| `no-store` | Don't store it anywhere. |
| `private` | Only the user's own browser may store it. |
| `public` | Shared caches may store it, even for a request that carried `Authorization`. |

A worked example: `Cache-Control: max-age=60, stale-while-revalidate=30` with `Age: 50` means the copy has 10 seconds of freshness left. For 30 seconds after that, the edge can still serve it while it refreshes.

## A different lifetime at the edge

Sometimes you want browsers to keep a file for a minute but the edge to keep it for an hour. Cloudflare reads `CDN-Cache-Control` (and the Cloudflare-only `Cloudflare-CDN-Cache-Control`) with the same directives, but only for the CDN. Browsers keep following `Cache-Control`.

If both CDN headers are present, Cloudflare uses the Cloudflare-only one. An edge cache rule in the dashboard overrides both for how long the file stays at the edge.

> [!important]
> A personalized response without `private` or `no-store` can be stored and served to other users. Mark per-user responses explicitly, and give shareable ones a key and lifetime on purpose. See [[REST APIs]].

## Sources

- [Cloudflare cache keys](https://developers.cloudflare.com/cache/how-to/cache-keys/)
- [MDN Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)
- [Cloudflare CDN-Cache-Control](https://developers.cloudflare.com/cache/concepts/cdn-cache-control/)
