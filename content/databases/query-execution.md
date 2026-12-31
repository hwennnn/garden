---
title: Query Execution
tags: [databases]
date: 2026-10-26
description: The planner picks scans and joins, and the executor runs nested-loop, merge, or hash joins over those inputs.
---

Query execution is how a database turns a SQL query into steps that produce rows. [[SQL Basics|SQL]] says what result you want. The planner picks a plan for getting it, and the executor runs that plan.

## How the planner chooses

The PostgreSQL planner builds many candidate plans and keeps the one it expects to be cheapest. It works with *paths*, cut-down sketches of plans, and only turns the winner into a full plan tree.

For each table it considers:

- A **sequential scan**, which is always possible.
- An **index scan**, when a condition matches an index.
- An index whose order matches `ORDER BY`, or helps a merge join.

Then it picks join strategies and a join order. With fewer tables than the `geqo_threshold` setting, it searches join orders almost exhaustively. With more, a genetic search keeps planning time down. The final tree is scans and joins, plus nodes such as sorts and aggregates.

```mermaid
flowchart LR
  SQL[SQL query] --> Planner[planner: compare paths by cost]
  Planner --> Tree[plan tree: scans, joins, sorts, aggregates]
  Tree --> Executor[executor]
  Executor --> Rows[result rows]
```

## Nested loop join

For every row on the left, scan the right side. It is easy to build and can be very slow. It works well when the right side is an index lookup using the current left row's value.

A *block* nested loop reads the outer table in chunks to cut I/O. With B buffer frames, it uses B − 2 for the outer table, one for the inner table and one for output.

## Merge join

Sort both inputs on the join columns, then walk them together and output matches. Each input is read once. The sort can be skipped if an index already returns rows in join order.

It slows down when one key value matches many rows on both sides, since all those pairs must be produced.

## Hash join

Read one side (the *build* side) into a hash table keyed on the join columns. Then scan the other side (the *probe* side) and look each row up. Only the build side needs to fit in memory.

Two rows in the same bucket may still have different keys, so keys are compared again on a match. A Bloom filter built alongside the hash table can skip probe rows that cannot match.

When the build side does not fit, a **Grace hash join** splits both inputs into partitions with the same hash function. Each pair of matching partitions is then joined in memory. A partition that is still too big is split again with a different hash function.

## Picking one

| Algorithm | Good when | Bad when |
| --- | --- | --- |
| Nested loop | The inner side is an index lookup, or both sides are tiny | The inner side is fully scanned for each outer row |
| Merge join | Inputs are already sorted, or the output must be sorted | One key value repeats heavily on both sides |
| Hash join | The join is on equality over the whole join key and the build side fits in memory | The condition is not equality on the full key |
| Grace hash join | The build side is too big for memory | One key is so common its partition never fits |

No single algorithm wins every query. Hash joins are almost always cheaper than sort-based joins. Sort-merge can still win on non-uniform data, when the data is already sorted on the join key, or when the output must be sorted. [[Database Indexes]] decide whether a nested loop or a merge join can skip a scan or a sort. [[ClickHouse]] has its own versions of these joins.

## Reading EXPLAIN ANALYZE and catching N+1 queries

Running `EXPLAIN (ANALYZE, BUFFERS)` executes your query and prints the exact plan PostgreSQL used, showing the planner's **estimated** row counts beside the **actual** rows and disk/memory buffer reads ([PostgreSQL EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)). Large row-estimate errors usually mean stale table statistics (`ANALYZE` needed) or a missing composite index, causing the planner to pick a nested loop over a hash join.

A second common bottleneck happens above the planner: an **N+1 query** fetches N parent rows in one query and then runs N separate queries in a loop to load child rows ([backend fundamentals checklist](https://x.com/jahirsheikh8/status/2113555622524494081)). Even when each child lookup hits an index, N network round trips add up quickly. Replace the loop with a single `JOIN` or batched lookup (`WHERE parent_id = ANY($1)`).

## Sources

- [PostgreSQL: Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [Backend and concurrency fundamentals checklist](https://x.com/jahirsheikh8/status/2113555622524494081)
- [PostgreSQL: Planner/Optimizer](https://www.postgresql.org/docs/current/planner-optimizer.html)
- [CMU 15-445 lecture notes: Join Algorithms](https://15445.courses.cs.cmu.edu/fall2025/notes/12-joins.pdf)
