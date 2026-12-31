---
title: Concurrent Session Writes
description: Two processes resuming the same append-only agent session file fork its history, and a whole-file rewrite can silently lose entries.
tags: [ai-infra]
date: 2026-10-26
---

If you open the same saved agent session in two terminals at once, the two copies can quietly split the history or even lose messages. Here is why, using the open-source pi coding agent as the example.

pi saves a session as a JSONL file: one entry per line, each with an `id` and a `parentId`, so the entries form a tree. Normal writes add a new line at the end and never change old ones. On resume, a process reads the whole file into memory, remembers its current last entry (the leaf), and from then on adds entries whose `parentId` is that leaf. It never reads entries another process writes.

```mermaid
flowchart LR
  L176[entry 176] --> A177["177: A's message"]
  L176 --> B178["178: B's message"]
  A177 --> A179["179: A's reply"]
  B178 --> B180["180: B's reply"]
```

## Two resumes, one file

If terminals A and B resume the same session, both hold the same 176 entries in memory. When each sends a message, both new entries point at entry 176, and the chain forks. Each answer is generated from its own branch, and neither side sees the other. On the next resume, the last non-header entry becomes the leaf, so B's branch is restored by default and A's stays in the file. The tree can *represent* the fork, but nothing coordinated the two into one conversation.

Appending with a synchronous write is not a lock:

- **Append:** put the bytes at the end of the file.
- **Synchronous:** *this* process waits until its own write finishes.
- **Cross-process lock:** while one process uses the session, the other must wait or is refused.

Only the lock stops two processes using the session at once. Appending alone also doesn't promise that a JSON line can never get mangled when two writers race.

## The whole-file rewrite

A format migration that rewrites the file is worse. Opening with mode `"w"` truncates the file to zero bytes, then writes the process's in-memory copy. If A read the old file, B then migrated it and appended a message, and A rewrites from its stale copy, B's message is gone. A tree structure cannot prevent or recover that loss.

| Mechanism | Prevents | Does not prevent |
|---|---|---|
| Append-only lines | Overwriting old entries | Forked history |
| id/parentId tree | Losing either branch on append | Uncoordinated conversations |
| Cross-process lock or version check | Two writers at once | Nothing above, if enforced everywhere |

> [!important]
> If two processes can open the same session, take a lock or compare a version before writing, and never rewrite the file from a copy read earlier.

Related: [[state-context-and-memory|State Context and Memory]], [[leases-and-fencing|Leases and Fencing]].

## Sources

- [Concurrent resume of one session file (in Chinese)](https://x.com/htt_keyboarder/status/2111656199657848922)
