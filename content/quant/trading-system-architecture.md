---
title: Trading System Architecture
description: The watch-decide-send loop behind automated trading, split into signals, strategy and execution under a risk envelope.
tags: [quant, trading-systems]
date: 2026-11-03
---

An automated trading system runs one loop millions of times a day: watch the market, decide what the new information means, and send an order before competitors do ([source](https://newsletter.pragmaticengineer.com/p/optiver)). Market makers run this loop to quote buy and sell prices and earn the spread.

## Signals, strategy, execution

```mermaid
flowchart LR
  X[exchange] --> S[signals: market data, pricing, ML]
  S --> St[strategies, many in parallel]
  St --> E[execution: send order only]
  E --> X
  R[risk system: can block trades, stop strategies] -.wraps.-> St
  H[trader: tune parameters] -.feedback.-> St
```

- **Signals** gather prices and order-book data and run pricing and ML pipelines.
- **Strategy** decides what and how to trade. Many run at once, each on an asset class.
- **Execution** only sends orders. No other logic is allowed there, as a strict separation of concerns.
- **Risk** wraps all strategies, sees their combined exposure, and can block trades or stop a strategy. Automated checks matter where reactions must beat human speed.

## Repricing after a trade

A trade changes the fair price of related contracts. For options, a "retreat" reprices the whole surface of related options, which for a broad index can be thousands of contracts. The old quotes are stale the moment the trade happens, and faster firms can trade against them. Ten years ago a retreat took seconds. Now it takes nanoseconds.

## Speed at every layer

- For nanosecond paths, much of the loop can live on one FPGA or ASIC, with strategy responses precomputed for every expected input and burned into hardware.
- C++ for low-latency code, Python for modeling and tools, Rust appearing in research tooling.
- CI runs on bare metal with the custom hardware and kernel, so performance tests are predictable. That means planning CI capacity like production capacity.
- A nanosecond timestamp type was added to Postgres, and a fan-out feed built on its write-ahead log sends pricing and config to clients without the extra disk reads a broker might add.

Latency is now the floor rather than the edge. Firms invest more in better models than in shaving latency further.

> [!important]
> Keep execution dumb and put a risk layer over every strategy. One bug in an automated trading system once caused a $440M loss.

Related: [[distributed-systems/market-data-platform|Market Data Platform]], [[distributed-systems/order-management|Order Management]], [[backend/idempotency|Idempotency]].

## Sources

- [Software engineering at a proprietary trading company](https://newsletter.pragmaticengineer.com/p/optiver)
