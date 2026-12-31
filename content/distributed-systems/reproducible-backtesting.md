---
title: Reproducible Backtesting
tags: [distributed-systems]
date: 2026-10-26
aliases: [backtesting]
description: "A reproducible backtest pins code, data, environment, and execution assumptions for one run."
---

A reproducible backtest pins everything one run depends on: code, data, environment, and execution assumptions. It points at a fixed run spec, not at a job id or a `latest` path that can change underneath it.

"Reproduce" can mean identical bytes, numbers within a tolerance, or the same trading decisions. Pick one before you build anything.

## How the parts fit

```mermaid
flowchart LR
  API[experiment API] --> DB[metadata + outbox]
  DB --> S[scheduler]
  S -->|CPU slot| Run[isolated runner]
  M[pinned manifest] --> Run
  Run --> E[engine: simulated time]
  E --> A[artifacts]
```

- The **experiment API** writes run metadata plus an [[backend/transactional-outbox|outbox]] message.
- The **scheduler** hands out CPU. Once a runner gets a slot, it picks up the message and loads the pinned data manifest.
- The **engine** moves simulated time forward, shows the strategy only the data it is allowed to see, and updates the portfolio.

A request key lets a client safely retry one submission. It should not merge two separate experiments that happen to use the same parameters.

## No peeking at the future

At simulated time t, the strategy may only see facts that were available at t. Filtering by event time is not enough, because a fact can be published or corrected later than it happened.

Say a record is effective at 09:00 but only published at 10:00:

| Prediction time | Can it use the record? |
|---|---|
| 09:30 | No, it wasn't published yet |
| 10:15 | Yes |

- A later correction must not change a run that was pinned to what was known back then.
- Store the resolved default values with the run. Changing a default later must not rewrite old runs.
- Code that reads the real clock leaks today's behavior into a historical run.

[Feast's point-in-time joins](https://docs.feast.dev/getting-started/concepts/point-in-time-joins) show one way to apply these cutoffs. Any store that applies the same cutoff works.

## Simulation pitfalls

State includes cash, positions, pending orders, rolling features, and strategy memory. Events with the same timestamp need an explicit order.

- Seeing a closing price doesn't mean you could trade any size at it. Delay, fills, fees, slippage, liquidity, and corporate actions are modeling choices, so write them into the run spec.
- **Survivorship bias**: testing only on names still listed today.
- Applying a corporate action twice looks plausible and is wrong.

## What runs in parallel?

Independent trials run in parallel. Days inside one portfolio usually don't, because day two needs day one's positions. Shared capital also stops you from splitting a portfolio by instrument.

If every trial rereads the same files, extra workers just overload storage. Cache the unchanging data partitions, keyed by their content version.

## Stale workers and checkpoints

A late worker must not overwrite the result of the attempt that is currently allowed to finish.

```mermaid
flowchart LR
  W[write artifacts under a unique attempt path] --> V[check outputs, write manifest with checksums]
  V --> G{still the current generation?}
  G -->|yes| P[publish]
  G -->|no| D[discard]
```

This is fencing with a generation number ([[distributed-systems/leases-and-fencing|Leases and Fencing]]). A worker that finishes after its job was reassigned can't replace the winner.

A checkpoint must hold the full simulation state and the input cursor, tied to the code, data, and engine versions. Restoring only the input offset and forgetting pending orders is not recovery. If you can't save full state, restart the run from the beginning; it is deterministic.

Cancelling is a request, not an instant stop. Fence publication so that "finished" and "cancelled" can't both win.

## Same code, different result?

Diff the two manifests before you blame the strategy. Exact bitwise matches are unrealistic when hardware or the order of floating-point sums differ, so state a tolerance.

> [!important]
> A backtest is only reproducible if its manifest pins code, data, environment, and assumptions, and the strategy sees only data available at each simulated moment.

## Sources

- [Feast point-in-time joins](https://docs.feast.dev/getting-started/concepts/point-in-time-joins)
