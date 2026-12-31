---
title: Event Delivery Pipelines
description: How an event pipeline moves usage events from clients to storage, why each event type gets its own stream, and how one busy stream scales on its own.
tags: [data-platforms, streaming, backend]
date: 2026-12-27
---

An **event** is a small record that something happened, such as a song being played or a search being run. An **event delivery pipeline** carries events from the machines that produce them to the storage and processing systems that use them, without losing them.

Think of a post office. Letters from every town arrive mixed together in one sack, and sorting them later is slow. If each kind of letter gets its own bag from the start, a busy kind of letter can get more sorters without slowing the others.

Spotify's event delivery system carries usage events that feed A/B tests, playlists, and charts. It must deliver complete data with predictable latency ([Spotify's event delivery: the road to the cloud, part I](https://engineering.atspotify.com/2016/02/spotifys-event-delivery-the-road-to-the-cloud-part-i)).

## The old design: one shared channel

The older system was built on Kafka 0.7. A producer on every service host tailed log files and sent lines onward. It treated events as plain lines and sent every event type in a log file over the same channel. An event counted as safely stored only once it was written to HDFS, the Hadoop file system, in a central location ([part I](https://engineering.atspotify.com/2016/02/spotifys-event-delivery-the-road-to-the-cloud-part-i)).

That caused several problems:

- A producer in one data center had to wait to learn that data reached disk in another, so slow transfers caused delays that were hard to recover from.
- If Hadoop was down, the whole pipeline stalled.
- One shared channel meant all event types shared one quality of service, and a real-time consumer had to read everything and filter.
- Data was sent unstructured, and a later conversion job added about 30 minutes of latency.
- End-of-file markers tracked completeness, and a machine that died could never send its marker.

As event volume grew, outages increased, and the tightly coupled parts made small changes risky, so the system was rewritten ([part I](https://engineering.atspotify.com/2016/02/spotifys-event-delivery-the-road-to-the-cloud-part-i)).

## The new design: one topic per event type

The new system lets producers hand events to nearby machines and get a quick acknowledgement. The rest of the pipeline takes responsibility for getting events to storage. Each event type got its own channel, called a **topic**, and events were converted to a structured format early ([Spotify's event delivery: the road to the cloud, part II](https://engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii)).

```mermaid
flowchart LR
  T[File tailer] --> EDS[Event delivery service: convert to structured format]
  EDS --> A[Topic: plays]
  EDS --> B[Topic: searches]
  EDS --> C[Topic: other event types]
  A --> JA[Export job for plays: 42 workers at peak]
  B --> JB[Export job for searches: 2 workers]
  C --> JC[One export job per event type]
  JA --> H[(Hourly buckets in storage)]
  JB --> H
  JC --> H
```

The four main parts are the file tailer, the event delivery service, a reliable persistent queue, and the export job. The tailer only forwards new events and stops caring once the event delivery service confirms receipt. The queue must hold undelivered messages for days in case storage is down ([part II](https://engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii)).

The new system ran in parallel with the old one, with matching interfaces at both ends, so performance and correctness could be checked before switching ([part II](https://engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii)).

## Choosing the queue

Kafka 0.8 was tried first. In production testing, mirroring between data centers dropped data while reporting success, mirror leaders lost track of leadership, and the producer could get stuck after broker restarts until the service was restarted. Spotify then tested Google Cloud Pub/Sub, a managed queue with at-least-once delivery that retains undelivered data for 7 days. After writing its own faster client, it published 2 million messages per second to Pub/Sub from one data center without service degradation ([part II](https://engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii)).

One Pub/Sub detail matters: messages are only kept once a subscription exists ([part II](https://engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii)).

## How one busy stream scales on its own

Because each event type has its own topic, each export job reads one event type. In the prototype, the smallest job consumed about 30 events per second with 2 workers, and the largest peaked around 100,000 events per second with 42 workers. Worker counts were set by hand. Message size mattered too: two jobs at about 20,000 events per second used 24 workers and 4 workers, because one had messages four times larger ([Spotify's event delivery: the road to the cloud, part III](https://engineering.atspotify.com/2016/3/spotifys-event-delivery-the-road-to-the-cloud-part-iii)).

The export jobs used Dataflow, a managed stream and batch processing service. They ran continuously and filled hourly buckets as data arrived. A **watermark** estimates when all events for an hour have arrived. Late events can't be added to a closed hour, because downstream jobs read each hour only once, so late events go into the current open hour. Events more than a day late were dropped ([part III](https://engineering.atspotify.com/2016/3/spotifys-event-delivery-the-road-to-the-cloud-part-iii)). See [[event-time-and-watermarks|Event Time and Watermarks]].

The old system's end-to-end latency was two hours on a perfect day and three on an average one. The new system's watermark lag was mostly under about 200 seconds, with spikes up to about 1,500 seconds from flaky writes to Hadoop over a VPN ([part III](https://engineering.atspotify.com/2016/3/spotifys-event-delivery-the-road-to-the-cloud-part-iii)).

The cost of one stream per type is more to manage: there were roughly 1,000 event types, so roughly 1,000 export jobs ([part III](https://engineering.atspotify.com/2016/3/spotifys-event-delivery-the-road-to-the-cloud-part-iii)).

> [!important]
> Separate streams let each event type scale, fail, and be consumed on its own. The price is more streams and jobs to operate.

Related: [[production-scaling-case-studies|Production Scaling Case Studies]], [[kafka|Kafka]], [[publish-subscribe|Publish-Subscribe]], [[change-data-capture|Change Data Capture]].

## Sources

- [Spotify's event delivery: the road to the cloud, part I (Spotify Engineering)](https://engineering.atspotify.com/2016/02/spotifys-event-delivery-the-road-to-the-cloud-part-i)
- [Spotify's event delivery: the road to the cloud, part II (Spotify Engineering)](https://engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii)
- [Spotify's event delivery: the road to the cloud, part III (Spotify Engineering)](https://engineering.atspotify.com/2016/3/spotifys-event-delivery-the-road-to-the-cloud-part-iii)
