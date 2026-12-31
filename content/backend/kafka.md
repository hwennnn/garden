---
title: Kafka
tags: [backend]
date: 2026-10-26
description: A retained, partitioned log where order holds inside one partition and consumers track their own offset.
aliases: [Kafka]
---

Kafka is a log of messages, split into **partitions** and kept for a set time. Reading a message does not delete it. Each consumer remembers its own position, called the **offset**, and moves it forward as it works.

A partition is the unit of both order and parallelism.

```mermaid
flowchart LR
  P[producer] -->|hash of key| T0[partition 0]
  P --> T1[partition 1]
  P --> T2[partition 2]
  T0 --> C1[consumer A1]
  T1 --> C1
  T2 --> C2[consumer A2]
  T0 -.-> G2[group B reads everything again]
```

## Order and consumer groups

- Order holds only inside one partition. Key messages by the business id, such as `order_id`, so all events for one order land in the same partition.
- Global order means a single partition.
- Within a consumer group, each partition goes to one consumer. Consumers beyond the partition count sit idle.
- A second group reads the same messages again, on its own offsets.

An event id and a version number solve different problems. A repeated id means a duplicate. A missing version in a stream of changes means a gap, so wait or rebuild instead of skipping ahead ([[Transactional Outbox]]).

## How messages get lost

- The producer uses `acks=0` or `acks=1`, and the leader dies before followers copy the write.
- A broker that was behind becomes leader (unclean leader election).
- A consumer commits its offset before it finishes the work, then crashes.

A setup that avoids these: `acks=all`, retries on, idempotence on, `replication.factor=3`, `min.insync.replicas=2`, unclean leader election off, and commit offsets only after processing. Use an [[Transactional Outbox|outbox]] to keep your database and your events in agreement.

The **ISR** (in-sync replicas) is the set of copies that are caught up. If it shrinks below `min.insync.replicas`, producers with `acks=all` get a `NotEnoughReplicas` error instead of a write that could be lost.

## How duplicates happen

- The producer timed out after a write that actually worked, and retried.
- The consumer crashed after processing but before committing.
- A rebalance handed a partition to a new consumer, which re-read some messages.

So default to at-least-once delivery and make consumers idempotent ([[Idempotency]]).

## What "exactly-once" covers

Kafka's exactly-once has two parts. The idempotent producer, on by default, tags writes with a producer id and sequence number so retries are not written twice. Transactions then write output messages and consumer offsets together. Consumers set `isolation.level=read_committed` to skip aborted writes.

This only covers Kafka to Kafka. A write to your own database or a payment call is still at-least-once, so it still needs its own dedup.

## Rebalances

A consumer that misses heartbeats (`session.timeout.ms`) or takes too long between polls (`max.poll.interval.ms`) loses its partitions. The classic rebalance stops the whole group. The cooperative-sticky assignor and static membership (`group.instance.id`) make rebalances smaller.

## Gotchas

### Backlog keeps growing

**Cause:** a slow consumer, a message that always fails, or a traffic spike.

**Fix:** find which one first. More consumers help only up to the partition count.

### Adding partitions breaks order

**Cause:** the partition is `hash(key) % N`, so a new `N` sends new messages for a key to a different partition. You also cannot reduce the count later.

**Fix:** choose the partition count up front with room to grow.

### A message that always fails

**Cause:** a bad message blocks its partition.

**Fix:** retry a few times with backoff, then send it to a retry topic or dead-letter queue. If order per key matters, also hold back later messages for that key.

### One hot key

**Cause:** one very busy key, such as a big merchant, fills one partition.

**Fix:** add a random suffix to spread it, but only if you do not need order for that key.

### Retries reorder messages

**Cause:** without idempotence, retries with more than one request in flight can reorder writes.

**Fix:** keep idempotence on. It keeps order with up to 5 requests in flight.

## Retention and compaction

Retention deletes old segments after a time or size limit. Compaction keeps only the latest value per key, which suits changelogs and Kafka's own `__consumer_offsets` topic.

Kafka is fast because it appends to disk in order, leans on the OS page cache, and sends data to consumers with `sendfile`.

> [!important]
> Exactly-once inside Kafka does not include your database. Make every consumer that writes elsewhere idempotent.

## Sources

- [Apache Kafka design](https://kafka.apache.org/41/design/design/)
- [Kafka producer configs](https://kafka.apache.org/41/configuration/producer-configs/)
