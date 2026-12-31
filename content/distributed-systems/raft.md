---
title: Raft
tags: [distributed-systems]
date: 2026-10-26
description: Raft elects one leader per term, replicates its log, and commits an entry once a majority has stored it.
---

Raft is a consensus algorithm: it keeps a log of commands identical across a group of servers. Each server feeds that log into its own copy of a state machine (say, a key-value store), so all copies end up in the same state. To clients, the group looks like one reliable server.

Raft keeps working as long as a majority is up. A cluster of five survives two failures. If three fail, it stops making progress, but it never returns a wrong answer. Raft assumes messages can be delayed or lost and servers can crash. It doesn't handle servers that lie (Byzantine faults).

## Followers, candidates, leaders

Every server is in one of three roles:

```mermaid
stateDiagram-v2
  [*] --> Follower
  Follower --> Candidate: no heartbeat before timeout
  Candidate --> Leader: wins a majority of votes
  Candidate --> Follower: sees a current leader or higher term
  Candidate --> Candidate: timeout, new election
  Leader --> Follower: sees a higher term
```

Time is split into numbered **terms**. Every message carries the sender's term. A server that sees a higher term updates its own and steps down to follower. Messages from an older term are rejected. There is at most one leader per term, and some terms elect nobody.

## Elections

A follower that hears no heartbeat for a while becomes a candidate. It bumps its term, votes for itself, and sends `RequestVote` to everyone. With votes from a majority, it becomes leader and starts sending heartbeats.

- **One vote per term.** Each server votes once per term and saves that vote to disk, so two candidates can't both win.
- **Random timeouts.** Each server waits a random time, such as 150–300 ms, before starting an election. Usually one server times out first and wins before the others start.
- **Up-to-date logs only.** A voter refuses a candidate whose log is behind its own. Logs are compared by the term of the last entry, then by its index. This makes sure every committed entry is on every future leader.

## Replicate, then commit

A client sends a command to the leader. The leader appends it to its log and sends `AppendEntries` to the followers. Once the leader has stored an entry from its own term on a majority, the entry is **committed**. The leader applies it to its state machine and replies to the client. Later messages tell followers the new commit index, and they apply the entry too. Slow or crashed followers get retried until they catch up.

A leader never rewrites or deletes its own entries. Each `AppendEntries` carries the index and term of the entry just before the new ones. If the follower doesn't have that entry, it says no, and the leader retries one step further back. Once they match, the leader's entries overwrite anything the follower had that disagrees.

A client that retries can still put the same command in the log twice. The log fixes the order, not duplicates, so the state machine has to ignore repeats ([[Idempotency]]).

> [!important]
> An entry is safe once a majority stores it. A new leader always has it, because voters reject any candidate whose log is behind theirs.

Related: [[replicated-state-machines|Replicated State Machines]], [[leases-and-fencing|Leases and Fencing]].

## Sources

- [In Search of an Understandable Consensus Algorithm (Raft)](https://raft.github.io/raft.pdf)
- [Raft consensus algorithm](https://raft.github.io/)
- [Raft slides, UIUC 2016](https://raft.github.io/slides/uiuc2016.pdf)
