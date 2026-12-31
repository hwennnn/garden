---
title: Database Types
tags: [databases]
date: 2026-10-26
description: Storage models from relational tables to key-value, wide-column, document, and vector stores, and the catch each one carries.
---

Databases come in a few families, and each one is built around a shape of data. Picking one is mostly about knowing what it's bad at.

| Kind | Good at | Examples | The catch |
|---|---|---|---|
| Relational | Tables, a schema, transactions, SQL joins | PostgreSQL, MySQL | Scaling up one machine is easier than sharding. Schema changes need migrations. |
| Key-value | Very fast lookup by key: caches, sessions, idempotency tokens, rate limits | Redis, Memcached, DynamoDB | No secondary indexes or joins. You must already know the key. |
| Batch (MapReduce) | Crunching huge datasets across a cluster | Hadoop | Results take minutes or hours. Spark, Flink, BigQuery and Snowflake replaced hand-written MapReduce jobs. |
| Wide-column | Heavy writes and time series; rows don't need the same columns | Cassandra, HBase, ScyllaDB | You design tables around the queries you will run, not around the data. |
| Document | Nested JSON-like records | MongoDB, Couchbase, Firestore | No enforced schema doesn't mean no structure. PostgreSQL and MySQL now have JSON columns too. |
| Vector | Nearest-neighbour search on embeddings | Pinecone, Weaviate, Qdrant, Milvus | If the search also filters on price, stock or location, keeping two engines in sync becomes the hard part. |

## Relational covers more than you'd think

PostgreSQL alone covers JSON documents (`JSONB`) and vector search (the `pgvector` extension), so a second engine isn't always needed. Add a key-value store like [[Redis]] for caching, not as the main copy of your data.

## Sources

- [Why challengers to relational databases fell short (video, in Chinese)](https://www.youtube.com/watch?v=IUUpxfa1SSw)
- [PostgreSQL JSON types](https://www.postgresql.org/docs/current/datatype-json.html)
- [pgvector: vector search for PostgreSQL](https://github.com/pgvector/pgvector)
- [MySQL JSON data type](https://dev.mysql.com/doc/refman/8.4/en/json.html)
