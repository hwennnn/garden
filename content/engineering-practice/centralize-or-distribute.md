---
title: Centralize or Distribute
description: Which engineering decisions one group should own for everyone, and which each team should make for itself.
tags: [engineering-practice, organizations]
date: 2026-11-03
---

Centralize-or-distribute is the question of whether a decision is made once by a central group or by the people closest to the work. Monolith vs microservices, git vs svn, and whether to merge duplicate code into one function are all versions of it ([source](https://www.pseudofreedom.com/p/centralized-vs-distributed)).

There's no single right answer, but there are good defaults. Centralize when switching is expensive or the work needs rare expertise. Let teams decide when their needs differ and a mistake is cheap to undo.

```mermaid
flowchart LR
  S[strictly central] --> B[central baseline, small deviations] --> T[central tooling, team usage] --> D[team decides]
  S --- s1[language, cloud, security]
  B --- b1[deploy pipeline, hiring, task tracker]
  T --- t1[on-call, repo settings, shared utilities]
  D --- d1[process, SLOs, coding style]
```

## One way to split it

- **Strictly central:** programming languages (one or two per platform), the cloud provider, and security standards. Each is costly to switch or needs expertise small teams don't have.
- **Central baseline, small deviations:** most services deploy the same way, but ML teams or teams under PCI or HIPAA need tweaks. Hiring gets a shared bar and levels, and a hiring manager can adjust for the role. Most teams can use the same task tracker, but a team that loves another one can try it. A team can also try a new managed cloud service for a prototype without waiting weeks for approval.
- **Central tooling, team usage:** the team that writes the code runs it, including on-call and incidents, but not every team should invent its own logging, metrics and rollback. Teams write their own tests and configure their own repos (merge vs rebase). Shared utilities like auth libraries, tracing and error reporting come as templates.
- **Team decides:** the development process, SLOs, how the team splits internally, coding style and build tools, and frameworks such as FastAPI or gRPC.

A good starting point is to let teams decide until that clearly stops working. Local decisions move faster, and a good local idea can still spread. As the company grows, more items move to the center.

## What drifting too far looks like

Regional teams told to "unblock yourself" move fast with few dependencies. Over years that produced fragmentation (different frameworks and infrastructure everywhere) and duplication (the same service built several times) at one trading firm ([source](https://newsletter.pragmaticengineer.com/p/optiver)). The fix was a global platform group, at about 30–40% of engineers against a more typical 15–20%, and CI rebuilt so code built in one region runs anywhere.

> [!important]
> Central control slows teams down, and full freedom duplicates work. Decide item by item, not once for the whole org.

Related: [[team-structure|Team Structure]].

## Sources

- [Centralized v.s. Distributed](https://www.pseudofreedom.com/p/centralized-vs-distributed)
- [Software engineering at a proprietary trading company](https://newsletter.pragmaticengineer.com/p/optiver)
