---
title: B+ Trees
tags: [databases]
date: 2026-10-26
aliases: ["B+ Trees"]
description: A B+ tree keeps values in sorted leaves and uses inner keys only to choose the next child.
---

A B+ tree is a balanced search tree that keeps keys sorted, and most database indexes are built on it. Every leaf sits at the same depth, so a lookup follows a short path that grows with the log of the number of keys.

Inner nodes hold only separator keys and child pointers. The values live in the leaves. That is the difference from a plain B-tree, which stores values in every node. Choosing which columns to index is covered in [[Database Indexes]].

## Searching

An inner node with k keys has k+1 children. Every inner node except the root stays at least half full. A search compares its key with the separators, picks a child, and repeats until it reaches a leaf. Keys inside a node are sorted, so that choice can be a binary search.

Most real B+ trees also link each leaf to its neighbors. Those sibling pointers are borrowed from a variant called the B-link tree. They turn a range scan into a walk along the leaves instead of a trip back to the root for every next key.

Sorted order also means a composite key can answer a prefix. An index on `(a, b)` can find all rows with `a = 5` and then scan sideways. A hash index cannot do that: it needs every column of its key.

## Inserting

An insert follows the separators down to one leaf and puts the key in sorted order. If the leaf has room, you are done.

If not, the leaf **splits**. Half the entries move to a new leaf, the middle key is *copied* up, and the parent gets a separator for the new leaf. If the parent is full too, it splits as well, but its middle key is *moved* up, since an inner key is only a signpost.

For example, say a leaf holds at most 3 keys and contains `10 20 30`. Inserting 25 splits it into `10 20` and `25 30`, and 25 is copied into the parent as the separator between them. A search for 27 now goes right of 25.

Splits can climb all the way to the root. Splitting the root adds a new level, so every leaf stays at the same depth.

```mermaid
flowchart TD
  Find[find the leaf] --> Fit{leaf has room}
  Fit -->|yes| Place[insert the key in order]
  Fit -->|no| Split[split the leaf and copy the middle key up]
  Split --> Parent{parent has room}
  Parent -->|yes| Link[point the parent at the new leaf]
  Parent -->|no| Push[split the parent and push its middle key up]
```

| Node | What it stores | What a split does with the middle key |
| --- | --- | --- |
| Inner | Separators and child pointers | Moves the key into the parent |
| Leaf | Keys and values, often a link to the next leaf | Copies the key into the parent |

## Deleting

A delete removes the entry from its leaf. If the leaf is still at least half full, that is it. Otherwise the leaf borrows an entry from a sibling, or merges with it and removes the parent's separator.

Merging right away can thrash: a run of inserts and deletes around the same key keeps splitting and merging one node. Real trees sometimes delay the merge.

## What the leaves hold

A leaf value is either a record ID that points into a heap, or the row itself. The second layout is called an index-organized table.

InnoDB uses that layout. Its manual calls its indexes B-trees and stores index records in the leaf pages. Pages are 16 KB by default, set when the instance is initialized. A clustered index leaf holds the whole row. A secondary index leaf holds its columns plus the primary key, so a column it lacks costs a second lookup.

## Node size and bulk loading

Node size depends on the storage. Large nodes make each disk read count. Small nodes suit memory, where a point lookup should not pull in bytes it does not need.

Building a tree one insert at a time splits constantly. When loading a fresh tree, sort the keys, fill the leaves in order, then build the parents bottom-up.

## Sources

- [CMU 15-445 lecture notes: Tree Indexes](https://15445.courses.cs.cmu.edu/fall2022/notes/08-trees.pdf)
- [The physical structure of an InnoDB index](https://dev.mysql.com/doc/refman/8.4/en/innodb-physical-structure.html)
- [InnoDB clustered and secondary indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)
