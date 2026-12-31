---
title: Trading Systems Roadmap
description: "An ordered checklist for quantitative reasoning and the systems behind electronic trading."
tags: [roadmap, quant]
date: 2026-10-28
---

Trading systems need two things: quick, careful reasoning about numbers and risk, and software that moves prices and orders fast without mistakes. Start with probability and estimation, then learn the systems that carry market data and orders.

## Quantitative fundamentals

Reasoning with numbers and uncertainty.

- [ ] [[quant/probability|Probability]]: the base of every pricing and risk idea
- [ ] [[quant/expectation|Expectation]]: average outcomes and fair value
- [ ] [[quant/mental-math|Mental Math]]: fast, reliable arithmetic
- [ ] [[quant/fermi-estimation|Fermi Estimation]]: order-of-magnitude guesses
- [ ] [[quant/clocks|Clock Hands]]: a classic angle-and-rate puzzle
- [ ] [[quant/classic-brain-teasers|Classic Brain Teasers]]: short puzzles that train step-by-step reasoning

## Systems core

How market data and orders move through a system.

- [ ] [[quant/trading-system-architecture|Trading System Architecture]]: the signals, strategy and execution loop
- [ ] [[os-networking/tcp-and-udp|TCP and UDP]]: why market data often rides on UDP
- [ ] [[distributed-systems/event-time-and-watermarks|Event Time and Watermarks]]: ordering events by when they happened
- [ ] [[distributed-systems/market-data-platform|Market Data Platform]]: ingesting and fanning out prices
- [ ] [[distributed-systems/order-management|Order Management]]: the life of an order
- [ ] [[distributed-systems/ledger-and-reservations|Ledger and Reservations]]: positions and holds that stay exact
- [ ] [[backend/idempotency|Idempotency]]: never sending an order twice

## Advanced

Testing strategies on history and handling heavy load.

- [ ] [[distributed-systems/reproducible-backtesting|Reproducible Backtesting]]: replaying history the same way every time
- [ ] [[databases/clickhouse|ClickHouse]]: fast queries over tick data
- [ ] [[distributed-systems/high-qps|High QPS]]: handling bursts of messages

