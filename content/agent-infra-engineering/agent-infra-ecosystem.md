---
title: Agent Infra Ecosystem
description: A map of the open-source tools near an agent trace and eval platform, from streaming and batch engines to tracing backends, eval and labeling tools, and vector search.
tags: [agent-infra-engineering]
date: 2026-10-28
---

An agent trace and eval platform has a lot of open-source tools around it: stream processors, schedulers, trace backends, labeling tools and vector search. You can build a working platform without any of them. Knowing what each one does tells you when it's worth adding and when a simpler piece will do.

## Streaming and batch processing

- **Kafka** is a durable, partitioned log. Use it when several consumers need the same stream, or to absorb ingest bursts before ClickHouse ([[kafka|Kafka]]).
- **Flink** runs stateful stream jobs with event-time windows, such as "error rate per tenant per minute" ([[event-time-and-watermarks|Event Time and Watermarks]]).
- **Spark** runs large batch jobs, such as rebuilding a year of aggregates or preparing training data.
- **Ray** spreads Python work across machines, which fits embedding or scoring millions of traces with models.

## Orchestrators

**Airflow**, **Dagster**, and **Prefect** schedule batch pipelines as graphs of tasks. Dagster centers on the data assets each step produces; Airflow and Prefect center on tasks and flows. They suit nightly jobs. Per-request work with long waits and retries fits a workflow engine like Temporal better ([[queues-and-workflows|Queues and Workflow Engines]]).

## Observability tooling

The **OpenTelemetry Collector** receives, processes, and exports telemetry and is the usual first hop. **Jaeger** and **Grafana Tempo** are open-source trace backends worth reading for their storage and query designs ([[observability|Observability]]).

## Evals and labeling

Model-as-judge grading is the common way to score free-form output, with known biases you must check ([[learning-loops|Learning Loops]]). Open-source labeling tools such as Argilla give reviewers a queue and a form; you can also build a small one on your own scores table.

## Embeddings, search, and patterns

- **Embeddings** turn text into vectors so similar traces sit close together ([[tokens-and-embeddings|Tokens and Embeddings]]).
- **Vector search** finds nearest neighbors fast. HNSW is the common graph index; FAISS, pgvector, and ClickHouse's vector index all offer it (see [[web-crawling-and-search/billion-scale-vector-search|Billion-Scale Vector Search]]).
- **Clustering** groups similar failures; **anomaly detection** flags runs whose cost, latency, or score is far from normal. scikit-learn covers both for a first try.

## Developer-facing SDK platforms

Tools that generate SDKs from an OpenAPI spec keep clients in several languages in step with the API ([[api-surface-design|API Surface Design]]).

> [!important]
> Add a tool when a measured problem needs it. Each one is another system to run, upgrade, and debug.

## Sources

- [Apache Flink docs](https://nightlies.apache.org/flink/flink-docs-stable/)
- [Apache Spark docs](https://spark.apache.org/docs/latest/)
- [Ray docs](https://docs.ray.io/en/latest/)
- [Airflow docs](https://airflow.apache.org/docs/)
- [Dagster docs](https://docs.dagster.io/)
- [Prefect docs](https://docs.prefect.io/)
- [OpenTelemetry Collector](https://opentelemetry.io/docs/collector/)
- [Jaeger docs](https://www.jaegertracing.io/docs/latest/)
- [Grafana Tempo docs](https://grafana.com/docs/tempo/latest/)
- [Argilla](https://github.com/argilla-io/argilla)
- [HNSW paper](https://arxiv.org/abs/1603.09320)
- [FAISS](https://github.com/facebookresearch/faiss)
- [pgvector](https://github.com/pgvector/pgvector)
- [ClickHouse vector search indexes](https://clickhouse.com/docs/engines/table-engines/mergetree-family/annindexes)
- [scikit-learn outlier detection](https://scikit-learn.org/stable/modules/outlier_detection.html)
- [OpenAPI Generator](https://openapi-generator.tech/)
