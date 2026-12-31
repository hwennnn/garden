---
title: Billion-Scale Vector Search
description: Memory math for 1 billion embeddings, how HNSW, IVF-PQ, quantization, and DiskANN hit sub-100ms latency, and how filtered vector search works.
tags: [search, systems-performance]
date: 2026-12-24
---

**Vector search** finds documents with similar *meaning* even when they do not share exact words. An embedding model turns each passage and query into a **vector** (a list of numbers, such as 768 or 1,536 floats) where similar ideas sit close together; vector search returns the $k$ closest vectors to your query.

**Concrete example.** Searching for *"how to fix a flat tire"* can match a passage about *"replacing a punctured bicycle wheel"* because their vectors point in nearly the same direction. At 1 billion vectors, checking every vector one by one takes seconds and terabytes of RAM, so production engines use **Approximate Nearest Neighbor (ANN)** indexes (like HNSW or IVF-PQ) and compression (**quantization**) to return results in under 100 ms.

## The memory math for 1 billion vectors

Before choosing an index, compute the raw footprint for $N = 10^9$ vectors of dimension $d = 768$:

| Representation | Bytes per vector | Total for 1B vectors |
|---|---|---|
| Raw `float32` | $768 \times 4 = 3{,}072$ B | ~3.07 TB |
| `HNSW` ($M = 32$, raw `float32`) | $d \cdot 4 + M \cdot 2 \cdot 4 = 3{,}328$ B | ~3.33 TB RAM |
| Scalar quantization (`SQ8`, 1 B/dim) | 768 B | ~768 GB |
| Product Quantization (`PQ64`, 64 sub-vectors) | 64 B | ~64 GB |
| `PQ64x4` (4-bit codes, `OPQ`) | 32 B | ~32 GB |

That table explains why billion-scale vector search is first and foremost a memory-architecture problem.

## HNSW: fast in-memory graph search

**Hierarchical Navigable Small World (HNSW)** (Malkov and Yashunin, 2018) builds a multi-layer proximity graph, like a skip list for vectors:

```mermaid
flowchart TD
  L2[Layer 2: sparse long-range hops] --> L1[Layer 1: medium hops]
  L1 --> L0[Layer 0: dense local neighbors]
```

Search starts at the sparse top layer, greedily jumps across the space in a few hops, and refines on Layer 0 with a candidate beam of width `efSearch`. Per the [FAISS index guidelines](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index), memory is $(d \cdot 4 + M \cdot 2 \cdot 4)$ bytes per vector where $M$ (typically 16–64) is the max links per node.

HNSW delivers >95% recall in single-digit milliseconds, but at 1B raw vectors it needs >3 TB of RAM across a cluster (e.g., 16 nodes with 256 GB RAM each) and has expensive deletions.

## IVF-PQ and quantization: fitting 1B vectors in RAM

**IVF-PQ** combines two ideas (Jégou et al., 2011; FAISS):

1. **Inverted File (IVF)**: cluster the dataset into $C$ Voronoi cells using $k$-means (for 100 million to 1 billion vectors, FAISS recommends $C = 1{,}048{,}576$). At query time, probe only the `nprobe` nearest centroids instead of all 1B points.
2. **Product Quantization (PQ)**: split each 768-dim vector into $M$ sub-vectors (e.g., 64 slices of 12 dims) and quantize each slice to its nearest 8-bit centroid (256 centroids per slice). Each vector shrinks from 3,072 bytes to **64 bytes** (48x compression).

Distance computation becomes fast table lookups (Asymmetric Distance Computation, ADC), fitting 1B vectors in ~64 GB RAM. To recover recall lost to quantization, fetch `k * k_factor` (e.g., top 200) candidates with PQ and **rerank** them using higher-precision vectors stored on NVMe SSD.

For even higher compression, FAISS supports **OPQ** (rotating vectors before PQ), **SQ8** (4x compression with minimal recall drop), and **RaBitQ** (1-bit binary quantization with error bounds).

## DiskANN: 1B vectors on one machine with SSD

**DiskANN** (Subramanya et al., NeurIPS 2019) proves you do not need terabytes of RAM for graph search. It keeps compressed PQ vectors in **64 GB of RAM** for fast distance estimates, and stores the full-precision vectors together with their Vamana graph adjacency lists on a single **NVMe SSD**. Because each SSD read fetches a node's neighbors and full vector in one page, On the billion-point SIFT1B dataset, DiskANN served over 5,000 queries per second with under **3 ms** mean latency and 95%+ recall, on one 16-core machine.

| Index | 1B RAM footprint | Typical p99 latency | Recall@10 | Trade-off |
|---|---|---|---|---|
| Flat (exact) | ~3.07 TB | Seconds | 100% | Baseline; too slow at 1B |
| HNSW (float32) | ~3.33 TB | 2–10 ms | 95–99% | Fastest, highest RAM cost |
| IVF-PQ + SSD rerank | ~64–128 GB | 10–40 ms | 90–96% | Needs training; great RAM efficiency |
| DiskANN (Vamana + SSD) | ~64 GB + NVMe SSD | under 3 ms mean | 95%+ | Needs fast NVMe IOPS; single-node scale |

## Filtered vector search

Real queries combine vector similarity with metadata filters (`tenant_id = 42 AND published_at > 2026-01-01`):

- **Post-filtering**: run ANN for top-$k$, then drop non-matching docs. This works when the filter lets most documents through, but can return almost nothing when the filter is very selective.
- **Pre-filtering**: evaluate the metadata bitmap first, then brute-force scan the matching vectors. This is fast when only a small set of documents passes the filter, and too slow when millions do.
- **Inline (graph-aware) filtering**: pass the metadata bitmap into the HNSW/IVF traversal so the search only expands or collects matching nodes, falling back to pre-filter when selectivity is very low.

> [!important]
> Always plan for two-stage precision at billion scale: compressed vectors (PQ or SQ8) in RAM for fast candidate generation, plus exact or FP16 vectors on SSD to rerank the top 100–500 hits.

Related: [[keyword-search-and-bm25|Keyword Search and BM25]], [[hybrid-search-and-reranking|Hybrid Search and Reranking]], [[agent-infra-engineering/agent-infra-ecosystem|Agent Infra Ecosystem]].

## Sources

- [Efficient and Robust Approximate Nearest Neighbor Search Using HNSW Graphs (Malkov & Yashunin, arXiv:1603.09320)](https://arxiv.org/abs/1603.09320)
- [Product Quantization for Nearest Neighbor Search (Jégou, Douze & Schmid, IEEE TPAMI 2011)](https://inria.hal.science/inria-00514462v2)
- [FAISS Wiki: Guidelines to Choose an Index](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index)
- [DiskANN: Fast Accurate Billion-Point Nearest Neighbor Search on a Single Node (Subramanya et al., NeurIPS 2019)](https://www.microsoft.com/en-us/research/publication/diskann-fast-accurate-billion-point-nearest-neighbor-search-on-a-single-node/)
