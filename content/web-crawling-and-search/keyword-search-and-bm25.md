---
title: Keyword Search and BM25
description: How large-scale full-text search engines build inverted indexes, score matches with BM25, compress posting lists, and skip work with Block-Max WAND.
tags: [search, distributed-systems]
date: 2026-12-24
---

**Keyword search** finds documents containing your query words in milliseconds across hundreds of millions of pages. Instead of reading every document from start to finish, a search engine builds an **inverted index**, just like the index at the back of a textbook, that maps each word directly to the sorted list of document IDs where it appears (a **posting list**).

**Concrete example.** If Doc 1 is *"rust async crawler"* and Doc 2 is *"python crawler"*, the inverted index stores `crawler -> [1, 2]`, `rust -> [1]`, `python -> [2]`. To answer the query `rust crawler`, the engine intersects `[1]` and `[1, 2]` to get Doc 1, then scores how relevant it is using **BM25** (a formula that rewards rare matching words and avoids letting one long page dominate just by repeating a word).

## Inside an inverted index

An inverted index has two main parts, organized into immutable **segments** (like an LSM tree) that are merged in the background:

1. **Term dictionary**: maps each normalized token (lowercased, stemmed) to its posting list offset. Engines like [Apache Lucene](https://github.com/apache/lucene/blob/main/dev-docs/file-formats.md) and [Tantivy](https://github.com/quickwit-oss/tantivy) store the dictionary prefix index as a compact **Finite State Transducer (FST)** in RAM.
2. **Posting lists**: for each term, a sorted array of `(doc_id, term_freq, [positions])` entries.

For substring and regex search over source code, engines swap whole-word tokens for trigrams; see [[system-design/code-search|Code Search]].

## Posting-list compression

Because `doc_id` values in a posting list are strictly increasing, store **delta gaps** (`d[i] - d[i-1]`) instead of raw IDs. Small gaps compress tightly using **BitPacking / Frame-of-Reference (FOR)** in fixed blocks of 128 integers (used by Lucene and Tantivy) or **VByte** encoding.

A 128-integer block whose largest gap fits in 6 bits takes $128 \times 6 / 8 = 96$ bytes instead of 512 bytes for raw 32-bit ints. That is more than a 5x shrinkage, which keeps far more postings in the OS page cache and decodes with SIMD instructions.

## Scoring with BM25

**Okapi BM25** (Robertson and Zaragoza, 2009) scores a document $D$ for query $Q$ by rewarding rare terms (IDF), saturating repeated term frequency (controlled by $k_1$, typically $1.2$), and normalizing for document length (controlled by $b$, typically $0.75$):

$$\text{BM25}(D, Q) = \sum_{t \in Q} \text{IDF}(t) \cdot \frac{f(t, D) \cdot (k_1 + 1)}{f(t, D) + k_1 \cdot \left(1 - b + b \cdot \frac{|D|}{\text{avgdl}}\right)}$$

**Worked example:** suppose a corpus has $N = 1{,}000$ docs, average length $\text{avgdl} = 100$ words, and term `"crawler"` appears in $df = 10$ docs. Its IDF is $\ln\left(\frac{1000 - 10 + 0.5}{10 + 0.5} + 1\right) \approx 4.56$. In a 100-word doc containing `"crawler"` twice ($f = 2$), with $k_1 = 1.2, b = 0.75$:

$$\text{score} = 4.56 \cdot \frac{2 \times 2.2}{2 + 1.2 \times 1} = 4.56 \cdot \frac{4.4}{3.2} \approx 6.27$$

If the word repeats 20 times in the same doc, the TF factor only climbs from $1.375$ to $2.08$. Saturation stops keyword stuffing from dominating.

```python
import math

def bm25_term(tf: int, dl: int, avgdl: float, df: int, n_docs: int, k1=1.2, b=0.75) -> float:
    idf = math.log((n_docs - df + 0.5) / (df + 0.5) + 1.0)
    return idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * dl / avgdl))
```

## Fast top-k retrieval: WAND and Block-Max WAND

For a multi-word query like `"distributed web crawler"`, scoring every document in all three posting lists is wasteful when you only need the top 10.

- **WAND** (Weak AND, Broder et al., 2003) stores each term's global maximum possible score. It sorts posting cursors by current `doc_id` and jumps past documents whose sum of term upper bounds cannot beat the current 10th-best score in the top-$k$ min-heap.
- **Block-Max WAND** (Ding and Suel, 2011) stores a tighter maximum score for every 128-doc compressed block. If the block upper bounds fall below the heap threshold, the engine skips decompressing the entire block, while still returning the exact same top-$k$ results.

## Sharding and query serving

When an index outgrows one machine, partition documents across $S$ shards by `hash(doc_id) % S`:

```mermaid
flowchart LR
  Q[Query] --> Coord[Coordinator]
  Coord --> S1[Shard 1: local top-k]
  Coord --> S2[Shard 2: local top-k]
  Coord --> S3[Shard 3: local top-k]
  S1 & S2 & S3 --> Merge[Merge & Return Global Top-k]
```

Document-partitioned sharding keeps each shard self-contained, and you replicate shards for read throughput and fault tolerance. Because local shard IDF can drift slightly on small shards, either rely on uniform random hashing (close enough at millions of docs) or run a fast two-phase scatter-gather that shares global term counts first.

> [!important]
> Block-Max WAND is exact, not approximate. It skips blocks mathematically proven unable to enter the top-$k$ heap, giving you major speedups with zero loss in ranking quality.

Related: [[system-design/code-search|Code Search]], [[billion-scale-vector-search|Billion-Scale Vector Search]], [[hybrid-search-and-reranking|Hybrid Search and Reranking]].

## Sources

- [The Probabilistic Relevance Framework: BM25 and Beyond (Robertson & Zaragoza, 2009)](https://www.nowpublishers.com/article/Details/INR-019)
- [Efficient Query Evaluation Using a Two-Level Retrieval Process: WAND (Broder et al., CIKM 2003)](https://research.google/pubs/efficient-query-evaluation-using-a-two-level-retrieval-process/)
- [Faster Top-k Document Retrieval Using Block-Max Indexes (Ding & Suel, SIGIR 2011)](https://doi.org/10.1145/2009916.2010048)
- [Apache Lucene File Formats](https://github.com/apache/lucene/blob/main/dev-docs/file-formats.md)
- [Tantivy: Rust Full-Text Search Engine Library](https://github.com/quickwit-oss/tantivy)
