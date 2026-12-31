---
title: Compression in Columnar Storage
description: Encodings and general-purpose codecs used by column stores, and how to trade CPU for I/O.
tags: [storage-engineering]
date: 2026-10-26
---

Column stores compress well because a column holds values of one type, often sorted or repetitive. Compression trades CPU for I/O: fewer bytes read from disk and moved through memory, more cycles to decode.

## Two layers

**Lightweight encodings** use the shape of the values in the values and can sometimes be queried without full decompression:

| Encoding | Works when | Idea |
|---|---|---|
| Dictionary | Few distinct values | Store small integer codes plus a dictionary |
| Run-length (RLE) | Long runs of equal values, e.g. a sorted column | Store (value, count) |
| Delta | Monotonic values such as timestamps | Store differences |
| Double delta | Regular intervals | Differences of differences, mostly zeros |
| Bit packing / frame of reference | Small integer ranges | Store offsets from a minimum in few bits |
| Gorilla (XOR) | Slowly changing floats | XOR with previous value, encode leading/trailing zeros |

**General-purpose codecs** then squeeze the encoded bytes. By default ClickHouse uses LZ4 for parts under 100 MiB and ZSTD(3) for larger ones. ZSTD compresses better than LZ4, and levels above 3 rarely pay for the slower inserts.

In ClickHouse the two layers chain per column:

```sql
ts    DateTime CODEC(DoubleDelta, ZSTD(1)),
value Float64  CODEC(Gorilla, LZ4),
kind  LowCardinality(String)
```

Parquet follows the same pattern: dictionary and RLE/bit-packing encodings inside pages, then an optional codec per column chunk.

## What changes the ratio

- **Sort order** matters most. Sorting by low-cardinality columns first creates long runs ([[column-stores-and-mergetree|Column Stores and MergeTree]]).
- **Type width**: the narrowest type that fits (UInt16 instead of UInt64) helps before any codec.
- **Block size**: larger blocks compress better but cost more to read for a small range.

Measure on real data: compare compressed and uncompressed bytes per column (`system.columns` in ClickHouse) and query latency, since a smaller column that is slower to decode can lose.

> [!important]
> Encodings use what you know about the data, and the codec squeezes what is left. Sorting the table well often helps more than any codec choice.

## Sources

- [Compression in ClickHouse](https://clickhouse.com/docs/data-compression/compression-in-clickhouse)
- [Column compression codecs](https://clickhouse.com/docs/sql-reference/statements/create/table#column_compression_codec)
- [Parquet encodings](https://parquet.apache.org/docs/file-format/data-pages/encodings/)
- [Gorilla: a fast, scalable, in-memory time series database (VLDB 2015)](https://www.vldb.org/pvldb/vol8/p1816-teller.pdf)
- [Zstandard](https://facebook.github.io/zstd/)
