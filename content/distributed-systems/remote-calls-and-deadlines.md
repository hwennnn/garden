---
title: Remote Calls and Deadlines
description: A remote call can end with an unknown outcome, so it needs one absolute deadline and one layer that owns retries.
tags: [distributed-systems]
date: 2026-10-26
---

A remote procedure call (RPC) makes a network interaction look like a function call, but it has more possible outcomes. If the reply is lost after the server commits, the caller sees silence. Not seeing a result doesn't mean the operation failed.

```mermaid
sequenceDiagram
  participant C as caller
  participant S as server
  C->>S: request
  S->>S: validate and COMMIT
  S--xC: reply lost
  Note over C: deadline passes. Did the effect commit? Unknown.
```

## One absolute deadline

An **absolute deadline** is a fixed instant after which the operation is no longer useful. Each hop derives its remaining time from that instant. A fresh timeout per hop lets every layer spend the whole original budget again.

```text
request arrives at 12:00:00.000 with deadline 12:00:00.250
gateway spends 35 ms; service sees 215 ms remaining
service reserves 25 ms cleanup; dependency budget = 190 ms
retry begins only if remaining budget covers backoff + attempt + cleanup
```

Cancelling is a request, not an undo: it can't reverse work that already committed. So you need one of three things: a way to look up the outcome by a stable operation id, an [[idempotency|idempotent]] retry, or a later reconciliation. Don't promise exactly-once execution.

## Who owns the retry

**Retry ownership** gives exactly one layer the job of retrying. If three layers each make three attempts, one user request can turn into 3 × 3 × 3 = 27 attempts at the leaf service, all landing on the capacity that is already struggling.

The owning layer uses exponential backoff, random jitter, a maximum attempt count, and the remaining absolute budget. It retries only failures known to be safe to repeat. A timeout after a write was sent is an unknown outcome: look the operation up by its key before deciding to send it again.

| Decision | How it works | Watch out for |
|---|---|---|
| Absolute deadline | Every hop derives remaining time from one instant | Clock skew between hosts; leave time for cleanup |
| Outcome lookup | Query by stable operation identity | The lookup must read authoritative state |
| Retry | Repeat only under a declared policy | Amplification and duplicate effects |

## Circuit breakers and graceful shutdown

Retries protect against brief blips, not an outage. A **circuit breaker** watches error rates on a downstream dependency and switches through three states ([design before code](https://x.com/Av1dlive/status/2117660576575066412), [backend fundamentals](https://x.com/jahirsheikh8/status/2113555622524494081)): **closed** (normal traffic), **open** (fail fast immediately after the error threshold trips so callers do not pile up waiting on timeouts), and **half-open** (allow a small probe through after a cooldown to test recovery).

On the server side, pair readiness health checks (an endpoint that tells the load balancer whether this server can accept traffic) with **graceful shutdown**: when Linux sends `SIGTERM` (the polite stop signal during a deploy), flip readiness to false so no new requests arrive, let in-flight requests finish within a shutdown deadline, and only then close database pools and exit.

> [!important]
> A timeout bounds how long you wait. It says nothing about whether the work happened. Pair every retried write with a stable identity the server can deduplicate on.

Related: [[leases-and-fencing|Leases and Fencing]], [[distributed-systems-gotchas|Distributed Systems Gotchas]], [[rate-limiting|Rate Limiting]].

## Sources

- [Design before code](https://x.com/Av1dlive/status/2117660576575066412)
- [Backend and concurrency fundamentals checklist](https://x.com/jahirsheikh8/status/2113555622524494081)
- [Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/)
