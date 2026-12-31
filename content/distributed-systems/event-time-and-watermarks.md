---
title: Event Time and Watermarks
description: Rebuildable derived views, event-time windows closed by watermarks, late corrections, and why exactly-once needs a named boundary.
tags: [distributed-systems]
date: 2026-10-26
---

A derived view, such as a search index or a revenue dashboard, should be rebuildable from an authoritative log. Stream processing keeps that view current, and **event time** decides which window each fact belongs to.

```mermaid
flowchart LR
  DB[(transaction + outbox row)] --> Relay --> Log[(event log)]
  Log --> Search[search view]
  Log --> Dash[dashboard view]
  Snap[snapshot at position 840] -.replay > 840.-> Search
```

## Rebuilding a view

The [[transactional-outbox|outbox pattern]] writes the business change and an event row in one transaction, and a relay publishes it later. When a view goes wrong, restore a consistent snapshot that records its exact source log position, say 840, then replay positions strictly greater than 840. Without a recorded position, replay either skips or double-applies events.

## Event time and watermarks

**Event time** is when the event happened, stamped by the system that produced it. **Processing time** is when a worker sees it. Events arrive out of order. A **window** groups events over an interval, and a **watermark** is an event-time threshold: events with timestamps at or before it are now treated as late.

```text
5-minute event-time windows
watermark = max observed event time - 15 minutes
watermark passes window end   -> window closes, value published
late event within 24 hours    -> emit replacement value, retract old one
late event after 24 hours     -> audit queue, published value unchanged
```

This handles events that arrive late. It does not fix a producer whose clock is wrong. It also needs you to keep event IDs and their original timestamps. The price is that published results can change, and you hold state for the whole lateness window.

## Exactly-once needs a boundary

A **checkpoint** records progress and state so processing can resume. "Exactly once" only means something inside a named boundary. Within one transactional stream processor and its sink, atomic state and offset updates can give one committed effect per event. Across email, payments, or unrelated databases, use deduplication, [[idempotency|idempotent effects]], and reconciliation instead.

| Choice | Best fit | Cost | Failure test |
|---|---|---|---|
| Bulk replay | Bounded rebuilds and backfills | Higher result delay | Delete a view and rebuild from raw input |
| At-least-once stream | Prompt updates, repeat-safe effects | Deduplication state | Crash after effect, before acknowledgement |
| Bounded exactly-once | Transactional engine and sink | Coupling, checkpoint overhead | Crash around every commit boundary |
| Late correction | Event-time truth that improves | Consumers accept revisions | Delay events past the watermark |

> [!important]
> Coordinate the truths; rebuild the views. Any view you cannot rebuild from the log is a second source of truth.

Related: [[change-data-capture|Change Data Capture]], [[realtime-analytics|Real-Time Analytics]].

## Sources

- [Apache Flink: timely stream processing](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/)
- [Designing Data-Intensive Applications](https://dataintensive.net/)
