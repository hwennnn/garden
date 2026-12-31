---
title: Publish-Subscribe
tags: [backend]
date: 2026-10-26
description: Asynchronous one-to-many delivery through a topic, with push, fanout, filters, and at-least-once copies.
aliases: [pub/sub, pub-sub]
---

Publish-subscribe (pub/sub) is a way for services to talk without knowing about each other. A publisher sends a message to a topic once, and every subscriber of that topic gets its own copy. Think of it as a mailing list: you write to the list address, not to each reader.

It is a different shape from a queue, where each message goes to one consumer. For partitions and offsets in a log-based broker, see [[Kafka]].

```mermaid
flowchart LR
  P[publisher] --> T[topic]
  T --> Q[queue]
  T --> F[serverless function]
  T --> H[HTTP endpoint]
  T --> E[email]
```

## The parts

- **Message**: the data being sent, anything from a string to video or sensor readings.
- **Topic**: the channel. It keeps the list of subscribers interested in it.
- **Subscriber**: registers for a topic and handles messages independently of other subscribers.
- **Publisher**: sends messages to a topic without naming any receiver.

Publishers don't know who is listening, and subscribers don't know who sent the message. That makes it one-to-many.

## What a pub/sub system gives you

**Push delivery.** Subscribers are notified when a message arrives, so they don't have to poll.

**Fanout.** One publish is copied to many endpoints of different types: queues, serverless functions, HTTP servers, and email addresses. Those endpoints can then work in parallel.

**Filtering.** A subscriber can set a filter policy so it only gets the messages it cares about.

**Two-way messaging.** A service can be both a publisher and a subscriber.

**At-least-once delivery.** Most systems store copies of each message on several servers. That means a subscriber may see the same message twice, so handlers should be [[Idempotency|idempotent]].

**Security.** Topics authenticate publishers, and messages can be encrypted in transit and at rest.

Pub/sub is how most event-driven systems pass events around. An event is a state change, such as an item being added to a cart.

## Queue vs pub/sub

| | Queue | Pub/sub |
|---|---|---|
| Who gets a message | one consumer | every subscriber gets a copy |
| How long it lives | until processed and deleted | delivered to each subscriber |
| Who knows whom | producer targets a queue it knows | publisher doesn't know subscribers |
| Ordering | strict ordering can become a bottleneck | subscribers work at the same time |

You often combine them: a topic fans out to several queues, and each queue feeds its own pool of workers.

## When to use it

- Kick off several unrelated tasks from one event, such as "order placed" triggering email, invoicing, and analytics.
- Send alerts to the components and users that need them.
- Log the same events to several systems.
- Copy live data from production to a test environment.
- Stream data from IoT devices to backends.

For how one event pipeline gave each event type its own stream, see [[event-delivery-pipelines|Event Delivery Pipelines]].

## Sources

- [What is pub/sub messaging?](https://aws.amazon.com/what-is/pub-sub-messaging/)
- [Event-driven architecture](https://aws.amazon.com/event-driven-architecture/)
- [Message queues](https://aws.amazon.com/message-queue/)
