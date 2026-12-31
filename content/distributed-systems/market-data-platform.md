---
title: Market Data Platform
tags: [distributed-systems]
date: 2026-10-26
aliases: [market data]
description: "How a market data platform keeps raw provider events, turns them into clean rows, and serves both live prices and replayable history."
---

A market data platform takes in price and trade events from data providers and serves them two ways: the latest price right now, and history you can replay. The main idea is simple. Keep every raw event, and treat everything else as something you can rebuild.

```mermaid
flowchart LR
  P[provider adapters] --> L[durable ingest log]
  L --> R[(raw archive)]
  L --> N[normalize with a transform version]
  N --> Live[latest-price cache]
  N --> H[(columnar history + dataset manifest)]
```

## Three layers

- **Raw archive**: each provider event exactly as it arrived. This is the evidence.
- **Normalized rows**: the raw event read by a named, versioned transform. This is one interpretation of the evidence.
- **Derived views**: the latest-price cache and dataset manifests, built from normalized rows.

Don't report an event as accepted until it is written to the durable log. The provider's feed may recover from loss in its own way, so don't assume its guarantees match yours. Because the raw archive is kept, you can build a new transform by replaying it, even after the original source stops serving that history.

## What makes an event unique?

A raw event carries its source, session, channel, sequence number or event id, `received_at` time, a hash of the payload, and a pointer to the raw bytes.

- Sequence numbers can reset each session, so key on session plus sequence.
- Don't dedupe on timestamp, price, and quantity. Two real trades can share all three.

A normalized row adds a stable instrument id, event time, `available_at`, `observed_at`, event type, scaled price, size, and the transform version. Ticker symbols get reused and renamed, so map each one to an instrument id with a valid-from and valid-to range.

## Corrections and conflicts

Providers correct earlier data. Keep both versions of the row. Say a price is corrected at 11:00:

| Question | Answer |
|---|---|
| What did we know at 10:30? | The old price |
| What do we know now? | The corrected price |
| An experiment pinned to yesterday's manifest | Still the old price |
| A new dataset version | Includes the fix |

If two sources disagree, record where each value came from and apply an explicit priority rule. Don't quietly average them.

## Gaps and ordering

Sequence 101, 102, 104 shows a gap. It doesn't prove 103 never existed. You can wait a short, bounded time for it, ask the source to resend, or rebuild from a checked snapshot. Until then, mark anything built on that data as incomplete.

An order book starts from a snapshot at sequence S, then applies checked updates after S. One missing cancel leaves the book wrong while the process still looks healthy.

Arrival order by wall clock is not the source's order. Separate venues may have no single order at all.

## What does exactly-once mean here?

It means one source event produces one committed effect in one sink. Replays still happen, so the sink must ignore repeats by keying on the event's identity ([[backend/idempotency|Idempotency]]). [[backend/kafka|Kafka]]'s transactions cover Kafka itself. For an outside database, the usual fix is to store the consumer's offset in the same place, and the same transaction, as its output.

## Failure and scale

- **Bad schema**: keep the raw event, quarantine the normalized output, and alert on the quarantine rate.
- **Slow consumer**: bound the buffers, keep the input replayable, and decide where loss is allowed. Keeping only the latest quote is fine for a live display, but not for an archive of all trades.
- **Hot key**: partition by the key whose order must be kept. More partitions don't help one overloaded key.

A quick capacity check, with 300-byte events:

| Load | Math | Result |
|---|---|---|
| Steady | 20,000 events/s × 300 B | 6 MB/s |
| One day | 6 MB/s × 86,400 s | about 518.4 GB |
| 30 days | 518.4 GB × 30 | about 15.6 TB |
| Burst | 100,000 events/s × 300 B | 30 MB/s |

These are uncompressed, before replication and indexes. The latest-price cache and the columnar history need different resources, so split them once large history scans start slowing live ingest.

> [!important]
> Keep the raw events. Every other layer can be rebuilt from them.

## Sources

- [Apache Kafka design](https://kafka.apache.org/41/design/design/)
