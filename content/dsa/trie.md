---
title: Trie
tags: [dsa]
date: 2026-10-26
aliases: [prefix tree]
description: "A trie stores strings as paths of characters, so words with the same prefix share the same path."
---

A **trie** (prefix tree) stores strings as paths from a root, one character per edge. Words that start the same way share the same path, so "car", "cart" and "cat" all begin with one `c → a` branch.

That makes prefix questions cheap. Checking whether any word starts with `pre` walks three edges, no matter how many words are stored.

```mermaid
flowchart TD
  R((root)) -- c --> C((c)) -- a --> A((a))
  A -- r --> CAR(("car ✓"))
  A -- t --> CAT(("cat ✓"))
  CAR -- t --> CART(("cart ✓"))
```

The ✓ is an **end mark**: a word stops at that node. The node for `ca` has no mark, because "ca" was never inserted.

## Insert, search and prefix check

Each node holds a map from character to child, plus the end mark.

```python
class TrieNode:
    def __init__(self):
        self.children = {}
        self.end = False

def insert(root, word):
    node = root
    for ch in word:
        node = node.children.setdefault(ch, TrieNode())
    node.end = True

def walk(root, s):
    node = root
    for ch in s:
        node = node.children.get(ch)
        if node is None:
            return None
    return node
```

- `startswith(p)` is true when `walk(root, p)` finds a node.
- `search(w)` also needs that node's `end` to be true.

With "car", "cart" and "cat" stored, `search("ca")` is false but `startswith("ca")` is true. The three words use 5 nodes plus the root. Every operation costs O(length of the string).

## Deleting a word

Clear the end mark on the last node. To save memory, walk back up and drop any child that now has no children and no end mark.

## Tries on bits

The same shape works on the bits of integers, from the highest bit down. That version answers "which stored number gives the largest XOR with x?" and has its own page, [[XOR Trie]].

## Going further

A binary trie with counts, which supports deletes, is on [[dsa/competitive-programming/trees-and-sets|XOR Tries, Weighted DSU and LCA]].

## Sources

- [PyRival Trie.py](https://github.com/cheran-senthil/PyRival/blob/master/pyrival/data_structures/Trie.py)
