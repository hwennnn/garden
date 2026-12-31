---
title: Code Search
description: Searching code across many repositories with an ngram index, indexing by commit so results stay consistent, and checking permissions at query time.
tags: [system-design]
date: 2026-10-26
---

**Code search** finds exact text, regular expressions and symbol names across many repositories. It is harder than normal text search because people search for substrings like `limits` or `arguments?`, not just whole words, and because some code is private.

## The ngram index

A normal search index maps each word to the documents that contain it. Code needs substrings, so code search uses an **ngram index**: it maps every short run of n characters to the documents that contain it. With n = 3 (trigrams), the word `limits` becomes:

```
lim  imi  mit  its
```

To search for `limits`, look up all four trigrams and intersect their document lists. Only documents that contain every trigram can match, and a final pass checks the real text. A regular expression can be turned into a set of required substrings the same way.

The same trick indexes file paths and symbol names, which come from a service that parses each file and pulls out its definitions.

## Indexing by content

Git names every file version (a **blob**) by a hash of its content. Many repositories share the same files, so indexing each blob once saves a lot. In GitHub's code search, deduplication and delta indexing cut 115 TB of content down to about 28 TB of unique content.

```mermaid
flowchart LR
  push[git push event] --> crawl[Crawl changed blobs]
  crawl --> sym[Extract symbols]
  sym --> queue[Queue of documents]
  queue --> shard[Index shards build ngram indexes]
```

Only the changed blobs need crawling after a push. A queue between crawling and indexing lets each index shard work at its own pace.

## Consistent results per commit

Results should match one commit. If someone pushes while you search, you shouldn't see half of the new commit. So new documents become searchable only after the whole commit is processed, and earlier, consistent results stay visible until then.

## Permissions

Private code must never leak in a result. Check access twice:

1. **When the query comes in**, rewrite it to add a filter: public repositories, or private ones this user can read.
2. **Before returning results**, check permissions again, because access may have changed since the code was indexed.

## The query path

```text
parse query -> add permission filter -> send to every shard
  -> each shard intersects ngram lists and scores matches
  -> merge, re-sort, recheck permissions -> top results
```

Because blobs are spread across shards by hash, every query goes to every shard. In GitHub's system each shard answers in about 100 ms at p99.

Related: [[database-indexes|Database Indexes]], [[web-crawling-and-search/keyword-search-and-bm25|Keyword Search and BM25]], [[retrieval-and-grounding|Retrieval and Grounding]], [[cache-stampede-and-degradation|Cache Stampede and Degradation]], [[scaling-message-search|Scaling Message Search]].

## Sources

- [The technology behind GitHub's new code search (GitHub blog)](https://github.blog/engineering/architecture-optimization/the-technology-behind-githubs-new-code-search/)
- [Regular Expression Matching with a Trigram Index (Russ Cox)](https://swtch.com/~rsc/regexp/regexp4.html)
