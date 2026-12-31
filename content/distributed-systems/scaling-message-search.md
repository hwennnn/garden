---
title: Scaling Message Search
description: How a chat search index is built and scaled separately from message storage, following a message from write to searchable result.
tags: [search, scaling, distributed-systems]
date: 2026-12-27
---

A search index is a separate copy of data organized so that finding words is fast. It is not the database that stores the messages. It has its own limits, its own failures, and its own scaling plan, so a message must travel from storage into the index before anyone can find it by search.

Think of a library. The shelves hold the books, and the card catalog tells you which shelf to visit. If the catalog is behind, a new book exists but can't be found. If the catalog is down, you can still read books you already know about.

Discord indexes chat messages in Elasticsearch. An **index** in Elasticsearch is a named collection of documents, and each index is backed by one or more **shards**, each a Lucene index on disk ([How Discord indexes trillions of messages](https://discord.com/blog/how-discord-indexes-trillions-of-messages)).

## Following a message to a search result

```mermaid
flowchart LR
  W[Message is written] --> Q[Indexing queue: PubSub]
  Q --> RT[Router groups messages by destination index]
  RT --> B[Bulk index into one Elasticsearch index]
  B --> S[Search query reads that index]
```

1. A message is written to message storage.
2. It is placed on an indexing queue. The older design used Redis; the newer one uses Google Cloud Pub/Sub, which gives guaranteed delivery and tolerates large backlogs ([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages)).
3. Workers pull messages and group them into batches for **bulk indexing**, which writes many documents in one request.
4. The batch is written to the index for that message's server (called a guild) or direct message.
5. A search query reads that index and returns matching messages.

In the older design, messages were indexed lazily, and workers pulled chunks of messages to use bulk indexing ([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages)).

## What broke as search grew

- **The queue dropped messages.** When indexing fell behind, often after an Elasticsearch node failure, the Redis queue maxed out its CPU and dropped messages.
- **Bulk indexing failed as a group.** A batch of 50 messages could fan out to 50 nodes. If one node failed, the whole batch failed and every message was retried. With 100 nodes and batches of 50, one node failure made about 40% of bulk operations fail.
- **Large clusters had high overhead.** Clusters grew past 200 nodes, bulk operations spread further, and master nodes ran out of memory.
- **Upgrades were hard.** Because one unavailable node hurt so much, rolling restarts were impractical. Patching the log4shell vulnerability required taking search fully offline.
- **Big indexes hit a hard limit.** Lucene allows about 2 billion documents per index, and indexing fails past that.

([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages))

## The new design

**Smaller clusters in cells.** Elasticsearch runs on Kubernetes with the Elastic Kubernetes Operator, which helps with rolling restarts and upgrades. Many smaller clusters are grouped into logical **cells**. Indexes are kept near the recommended size of 200 million messages and 50 GB. Each cluster has separate master-eligible, ingest, and data nodes, spread across zones ([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages)).

**Batch by destination.** A router reads from Pub/Sub and sends each message to a task for its destination cluster and index. Each bulk request then talks to one index on one node, so a node failure only affects messages bound for that node ([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages)).

**Index direct messages by user.** Searching across all of a user's direct messages would be too expensive if messages were stored by conversation. Direct messages are now also indexed by user ID, in a separate cell, which stores each direct message twice ([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages)).

## Moving a very large server to more shards

Most indexes use a single primary shard, so a search touches one node. For very large servers, more shards let a query run in parallel, and the gain outweighs the coordination cost. The move keeps indexing and searching while it runs ([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages)):

1. Find a server whose message count is nearing Lucene's limit.
2. Create a new index in a cell dedicated to large servers, with up to twice the primary shard count.
3. Index new messages to both the old and the new index.
4. Run a job that indexes the server's historical messages into the new index. Searches still use the old index.
5. When history is complete, switch search queries to the new index.
6. Once the new index is trusted, stop indexing new messages to the old index and clean up the old copy.

This is the same pattern as [[online-data-migrations|Online Data Migrations]]: write to both, copy the past, switch reads, then remove the old copy.

## Results

The new system indexes trillions of messages with double the indexing throughput of the old one. Median query latency improved from 500 ms to under 100 ms, and p99 from 1 s to under 500 ms. It runs 40 Elasticsearch clusters with thousands of indexes, and upgrades and rolling restarts run automatically with no service impact ([Discord](https://discord.com/blog/how-discord-indexes-trillions-of-messages)).

> [!important]
> A search index is a derived copy. Plan how it catches up, what happens when indexing falls behind, and how to rebuild it without stopping writes.

Related: [[production-scaling-case-studies|Production Scaling Case Studies]], [[code-search|Code Search]], [[hot-partitions-and-request-coalescing|Hot Partitions and Request Coalescing]].

## Sources

- [How Discord indexes trillions of messages (Discord)](https://discord.com/blog/how-discord-indexes-trillions-of-messages)
