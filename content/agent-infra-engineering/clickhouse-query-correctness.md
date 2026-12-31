---
title: Correct Queries over MergeTree
description: How duplicates and late merges in ClickHouse affect results, and how ReplacingMergeTree, FINAL, query rewrites, and keyset pagination keep answers right.
tags: [agent-infra-engineering, databases]
date: 2026-10-28
---

ClickHouse merges parts in the background, at a time you don't control. Until a merge runs, duplicate or outdated rows are still visible. A fast query that counts a retried span twice, or a page of results that skips a row, is a correctness bug.

## Dedup with ReplacingMergeTree

`ReplacingMergeTree(version)` keeps one row per `ORDER BY` key during merges, the one with the highest version. An optional `is_deleted` column lets a row act as a delete marker. This fits retried OTLP exports and CDC updates.

The catch: dedup happens only at merge time. To read correct results before that:

- Add `FINAL` to the query. It finishes the dedup while the query runs, at some extra cost.
- Or rewrite the query to pick the latest row yourself, for example `argMax(col, version)` grouped by the key.

```sql
SELECT span_id, argMax(status_code, version) AS status
FROM spans_rmt
WHERE project_id = 42
GROUP BY span_id;
```

Choose the `ORDER BY` so that the dedup key is exactly "same logical row". If two different spans share a key, one is lost. Merges happen within a partition, so the partition key must never change for a row.

## Query rewrites

Some rewrites help ClickHouse skip data:

- Filter on the `ORDER BY` prefix, not on a function of it. `start_time >= X` can use the index; a filter on a different expression may not.
- Use `PREWHERE` (often applied automatically) to read a small filter column before the wide ones.
- Read the `EXPLAIN indexes = 1` output to see how many parts and granules each step kept.

## Keyset pagination

`LIMIT 50 OFFSET 5000` reads and throws away 5,000 rows, and rows inserted meanwhile shift the window so users see repeats or gaps. Keyset pagination instead remembers the last row seen and asks for rows after it.

```sql
SELECT start_time, span_id, name
FROM spans
WHERE project_id = 42
  AND (start_time, span_id) < ('2026-10-28 10:00:00', 'abc123')
ORDER BY start_time DESC, span_id DESC
LIMIT 50;
```

The cursor must be unique, so add a tie-breaker (`span_id`) to the time column. The `ORDER BY` in the query must match the cursor comparison exactly. On a table with unmerged duplicates, use `FINAL` or dedup in the query, or the same span can appear on two pages.

```mermaid
flowchart LR
  A[page 1: last = t3, id7] --> B["WHERE (t, id) < (t3, id7)"]
  B --> C[page 2: last = t1, id2]
  C --> D["WHERE (t, id) < (t1, id2)"]
```

> [!important]
> Treat every count and page as wrong until you have asked "what if a merge hasn't run yet?"

## Projects

- Insert the same 10k spans twice into a `ReplacingMergeTree`. Compare `count()`, `count() FINAL`, and the `argMax` rewrite, then run `OPTIMIZE TABLE ... FINAL` and compare again.
- Build an API that pages through spans with a cursor while a writer keeps inserting. Assert no span is missed or repeated.

## Sources

- [ReplacingMergeTree guide](https://clickhouse.com/docs/guides/replacing-merge-tree)
- [ReplacingMergeTree engine reference](https://clickhouse.com/docs/engines/table-engines/mergetree-family/replacingmergetree)
- [FINAL modifier](https://clickhouse.com/docs/sql-reference/statements/select/from#final-modifier)
- [PREWHERE clause](https://clickhouse.com/docs/sql-reference/statements/select/prewhere)
- [Paging without OFFSET](https://use-the-index-luke.com/no-offset)
