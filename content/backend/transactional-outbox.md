---
title: Transactional Outbox
tags: [backend]
date: 2026-10-26
description: The business change and the event row commit in one local transaction, and a relay publishes afterward at least once.
aliases: [outbox, inbox]
---

A transactional outbox saves a business change and the event that announces it in the same local database transaction. A separate relay publishes the event afterward. Delivery is at-least-once, so consumers deduplicate on the event ID.

```mermaid
flowchart TD
  app["app"] -->|"one transaction"| db[("orders table + outbox table")]
  db --> relay["relay (poller or CDC)"]
  relay --> broker["broker"]
  broker --> consumer["consumer (dedupes on event_id)"]
```

## Why not just publish?

Writing to the database and the broker separately is a dual write, and both orders break:

- **Commit, then publish.** A crash in between loses the event.
- **Publish, then commit.** If the commit fails, you sent an event for a change that never happened.

The outbox closes that gap because the event row commits or rolls back with the change. So the outbox table must live in the same database, and the same shard, as the data it describes.

It does not make the broker part of your transaction. The outbox only records the intent to publish. A crash after an external send still means a replay, so downstream effects need [[Idempotency]] ([[Order Management]] shows this for orders).

## How the relay reads the outbox

**Polling.** The relay runs a query like this, publishes the rows, then marks them sent:

```sql
SELECT * FROM outbox WHERE sent = 0
ORDER BY id LIMIT 500
FOR UPDATE SKIP LOCKED;
```

It is simple. Latency depends on the poll interval. `SKIP LOCKED` lets several relays share the table.

**Change data capture (CDC).** Tools such as Debezium tail the database's binlog or WAL. Events come out in commit order, and you can delete the outbox row right after inserting it, because the log already holds it. The cost is running a connector and keeping enough log around.

**Broker transactions.** RocketMQ sends a "half message" that consumers cannot see yet. The producer runs its local transaction, then commits or rolls back the message. If the broker hears nothing, it asks the producer's transaction checker to look up the result in the database. There is no outbox table, but you are tied to that broker.

### Polling by `id > last_seen` skips rows

**Symptom:** Some events are never published.

**Cause:** Transaction A takes id 10, B takes id 11, and B commits first. The poller sees 11, moves its cursor past it, and never sees 10.

**Fix:** Poll on `sent = 0`, only advance the cursor past ids older than your longest transaction, or use CDC.

## Ordering and duplicates

- **Per-key order.** Publish with `aggregate_id` as the key so one [[Kafka]] partition carries all events for one entity. Do not publish event N+1 for an entity until N succeeded, and never let parallel relays reorder one entity.
- **Duplicates.** If the relay publishes and then crashes before marking the row sent, it publishes again. That is expected.
- **Inbox.** The consumer-side mirror: insert `event_id` into a table with a unique constraint, in the same transaction as the effect. A duplicate insert means "already done, skip". This gives effectively-once processing on top of at-least-once delivery.
- **Versions.** Put a per-entity version in each event. An older version must never overwrite a newer one. If a delta arrives with a gap, wait or rebuild from the source of truth.

Every event should carry an event ID, entity ID, version, type, timestamp and schema version.

## Running it

- If the relay is down for an hour, the app keeps committing. Alert on the age of the oldest unsent row.
- A row that keeps failing gets backoff, then a `FAILED` status and an alert. It should not block other entities. If order matters, hold back the rest of that entity's events.
- Clean up with small batched deletes or by dropping daily partitions. One huge delete is a long transaction and causes replica lag.

> [!important]
> The outbox guarantees the event is not lost. It does not prevent duplicates, so every consumer must handle the same event twice.

## Sources

- [AWS transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)
- [Transactional outbox pattern](https://microservices.io/patterns/data/transactional-outbox.html)
- [Debezium outbox event router](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html)
- [RocketMQ transaction messages](https://rocketmq.apache.org/docs/featureBehavior/04transactionmessage/)
