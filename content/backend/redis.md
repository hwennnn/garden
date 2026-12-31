---
title: Redis
tags: [backend]
date: 2026-10-26
description: An in-memory data-structure server whose commands run one at a time, used for cache, limits, and short-lived locks.
aliases: [Redis]
---

Redis is an in-memory data-structure server. It runs commands on a single thread, so each command, and each Lua script, finishes before the next one starts.

That makes Redis a good fit for caches, rate limits and short-lived coordination. It is a poor fit as the only record of money or stock. Even with persistence on, a Redis write and a database commit are never one atomic step.

## One thread for commands

Since Redis 6.0, extra I/O threads can read and write sockets, but they never run commands. Background threads handle slow chores such as freeing memory for `UNLINK`, fsyncing the AOF and closing files.

Because one thread runs every command, one slow command stalls everyone:

- A big key, such as a 10 MB string or a hash with a million fields, blocks the thread while it is read or deleted.
- `KEYS` walks every key (O(N)). Use `SCAN` instead, and expect it to return some keys more than once.

## Data structures

| Type | Typical use |
|---|---|
| String | Cached values, counters |
| Hash | Fields of one object |
| List | Simple queues |
| Set | Deduplication |
| Sorted set | Rankings, delayed jobs (score = due time), sliding-window rate limits |
| Stream | Append-only log with consumer groups |

A large sorted set is a skiplist plus a hash table. The skiplist finds the start of a range in O(log N), and the hash table keeps `ZSCORE` at O(1).

## Persistence

Redis has two ways to save data to disk ([persistence](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)):

- **RDB** writes a point-in-time snapshot. It is compact and fast to load, but you lose every write since the last snapshot. Redis forks a child to write it. Copy-on-write means memory can nearly double if many pages change during the save.
- **AOF** appends every write to a log. With `appendfsync everysec`, a crash loses about one second of writes.

Since Redis 5, `aof-use-rdb-preamble yes` is the default. A rewritten AOF starts with an RDB snapshot and appends commands after it, so it loads fast and loses little.

## Replication and Cluster

Replication is asynchronous by default ([replication](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/)). If the primary acks a write and dies before a replica copies it, the write is gone after failover. `min-replicas-to-write` makes the primary refuse writes when too few replicas are keeping up. That shrinks the loss window but doesn't close it.

Sentinel handles failover for one primary. Cluster splits keys across 16,384 slots using `CRC16(key) mod 16384` ([cluster spec](https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/)). A multi-key command only works when all its keys are in one slot. A hash tag forces that: `{order:42}:items` and `{order:42}:total` both hash on `order:42`. When a slot moves, the server replies `MOVED` or `ASK` and the client retries on the right node.

## Cache-aside

The common pattern: read the cache first, and on a miss read the database and fill the cache with a TTL. On a write, update the database, then delete the cache entry.

```mermaid
flowchart LR
  R[Read] --> C{In cache?}
  C -->|yes| Hit[Return it]
  C -->|no| DB[(Database)] --> Fill[Set cache with TTL] --> Hit
  W[Write] --> U[Update database] --> D[Delete cache key]
```

Why delete instead of update? Deleting is idempotent. Updating races: request B writes a new value to the cache, then a slower request A overwrites it with an older one. Deleting before the database write leaves a bigger stale window than deleting after it. If the delete fails, retry it, for example from the database's change log.

Three classic cache failures:

- **Penetration.** Requests for keys that don't exist miss every time and hit the database. Cache a short-lived "not found", or check a Bloom filter first. A Bloom filter can say "maybe" for a missing key, never "no" for a present one, and it can't delete entries.
- **Breakdown.** One hot key expires and every request rebuilds it at once. Let one worker take a `SET lock NX PX` lock and rebuild while the rest wait or serve the old value.
- **Avalanche.** Many keys expire at the same moment. Add random jitter to TTLs.

Don't use write-behind caching for money or orders. The cache can die before it writes to the database.

## Locks

A Redis lock is a key with a unique value and a TTL ([distributed locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)):

- Take it with one command, `SET key value NX PX ttl`. `SETNX` followed by `EXPIRE` can crash in between and leave a lock that never expires.
- Release it with a Lua script that deletes the key only if the value still matches. Otherwise you may delete the next owner's lock.

The lock can still be held by two clients. A paused client can wake up after its TTL ran out. A failover can promote a replica that never saw the lock. Redlock, which takes a majority of five independent primaries, is debated for the same reasons. For anything that must be correct, pass a fencing token, an increasing number the database checks on every write, or use etcd, ZooKeeper or a database constraint.

### Scripts and transactions don't roll back
**Symptom:** half of a Lua script's writes are applied after an error.

**Cause:** Redis doesn't roll back `MULTI`/`EXEC` transactions ([transactions](https://redis.io/docs/latest/develop/using-commands/transactions/)), and a Lua script that errors halfway keeps its earlier writes. A script also blocks the whole server while it runs ([Lua scripting](https://redis.io/docs/latest/develop/programmability/eval-intro/)), and in Cluster every key it touches must share a slot.

**Fix:** validate inputs before the first write, and keep scripts short. Use `WATCH` for optimistic checks.

> [!important]
> Redis is fast and atomic per command, but failover can drop acked writes. Keep the source of truth for money, stock and ownership in the database.

## Sources

- [Redis persistence](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)
- [Redis replication](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/)
- [Redis Cluster specification](https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/)
- [Distributed locks with Redis](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)
- [Scripting with Lua](https://redis.io/docs/latest/develop/programmability/eval-intro/)
- [Transactions](https://redis.io/docs/latest/develop/using-commands/transactions/)
- [SCAN](https://redis.io/docs/latest/commands/scan/)
