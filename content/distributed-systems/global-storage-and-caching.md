---
title: Global Storage and Caching
description: How a globally distributed storage service uses a nearby cache to avoid cross-region trips, and how change-based invalidation keeps cached data fresh.
tags: [distributed-systems, caching, scaling]
date: 2026-12-27
---

**Global storage** keeps application data for users spread across many regions. When the servers handling a request and the servers holding its data are in different regions, every read pays a **cross-region round trip**, the time for a request to travel there and back. A cache placed near the request servers can answer many of those reads locally.

Think of a library branch that keeps popular books on a shelf by the door. Readers skip the trip to the central archive. The catch is that a book on the shelf might be an old edition, so the branch needs a way to hear when the archive gets a new one.

OpenAI's online storage platform, Habitat, handles more than 70 million requests per second across almost 40 regions and serves more than 500 petabytes of data ([Rapidly scaling online storage to serve over 1 billion ChatGPT users, part I](https://openai.com/index/scaling-storage-one-billion-users-part-one/)). Reads are over 90% of its requests ([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)).

## Why data isn't simply stored near every user

Compute and storage capacity were often in different regions, so cross-region requests were unavoidable. Placing data near users is limited by physical cloud capacity, and in some regions there is a trade-off between storage for lower latency and compute for serving ([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)).

The platform uses three layers:

1. **Store data near users when capacity allows**, mainly for data residency needs.
2. **Replicate only the smallest, most latency-sensitive datasets widely**, such as authentication metadata needed on every request. Some accounts replicate to all 40 regions; others to at least one region per continent.
3. **Use integrated caching for everything else.**

([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/))

## The cache

Habitat has a distributed **lookaside cache**: the application asks the cache first, and on a miss it reads the database and fills the cache. The cache keeps recently accessed objects in Valkey servers, placed close to where user requests are processed. Caching helps within one region, and helps more across regions, where it hides cross-region latency ([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)).

```mermaid
flowchart LR
  U[User request] --> H[Storage service in the user's region]
  H -->|cache hit| C[(Local cache)]
  H -->|cache miss| D[(Database, possibly in another region)]
  D -->|fill cache| C
  D -->|change feed| I[Invalidation service]
  I -->|remove changed keys| C
```

## How stale can cached data get?

**Staleness** is how old a cached value is compared with the database. There are three common ways to limit it ([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)):

| Method | How it works | Weakness |
|---|---|---|
| Short TTL | Cached items expire quickly | Lower hit rate, because items must be fetched again often |
| Long TTL | Items stay cached longer | Higher hit rate, but stale data is served for longer |
| Invalidate on write | The application deletes the cache entry when it writes | Hard to get right; partial failures leave stale entries, and across regions the invalidation can race with database replication |

A **TTL** (time to live) is how long a cached item is kept before it expires.

Habitat invalidates using **change data capture** (CDC): a stream of changes from the database. It reads Azure Cosmos DB's change feed and propagates invalidations globally within seconds, which gives high hit rates while keeping staleness low. When data changes, the local cache entry is removed, so the next read misses and loads the latest version ([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)). See [[change-data-capture|Change Data Capture]].

"Within seconds" is the bound the post gives. During that window, a reader can still see the old value. So this cache suits data where a few seconds of staleness is acceptable, and data that must always be current should be read with that in mind.

## Results and limits

Together with replicating critical data into nearby regions and rewriting the service in Rust, these changes cut global read p50 latency from roughly 120 ms to roughly 10 ms, a 12x improvement. The slowest requests still fetch uncached data from storage, often across distant regions ([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)). **p50 latency** is the median: half of requests are faster.

## Hot keys and noisy neighbors

Before caching, one hot organization or key could overload a whole database, so hot keys were cached and cache misses used leases so misses would not overwhelm the database. In Cosmos DB, limits are enforced per physical partition, which several logical partition keys share, so a busy unrelated workload could disrupt core flows such as login. Later changes throttle the hottest keys first and give offline workloads lower priority ([part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)). See [[hot-partitions-and-request-coalescing|Hot Partitions and Request Coalescing]].

> [!important]
> A cache near the user removes cross-region trips only for hits. Decide how stale a cached value may be, and make sure invalidations actually reach every region's cache.

Related: [[production-scaling-case-studies|Production Scaling Case Studies]], [[redis|Redis]], [[cache-stampede-and-degradation|Cache Stampede and Degradation]], [[cdn|CDN]].

## Sources

- [Rapidly scaling online storage to serve over 1 billion ChatGPT users, part I (OpenAI)](https://openai.com/index/scaling-storage-one-billion-users-part-one/)
- [Rapidly scaling online storage to serve over 1 billion ChatGPT users, part II (OpenAI)](https://openai.com/index/scaling-storage-one-billion-users-part-two/)
