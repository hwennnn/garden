---
title: Team Structure
description: Teams, guilds, task forces and tribes as building blocks for an engineering org that blocks itself as little as possible.
tags: [engineering-practice, organizations]
date: 2026-11-03
---

Team structure is how an engineering org groups people so work moves without teams blocking each other. One model uses four building blocks: teams, guilds, task forces and tribes ([source](https://www.pseudofreedom.com/p/my-ideal-engineering-organization)).

Two principles drive it. **Autonomy**: people closest to the work make most decisions. **Self-sufficiency**: those people can easily get the expertise, tools and context they need.

```mermaid
flowchart TB
  Tr[tribe: nearby teams] --> T1[team A]
  Tr --> T2[team B]
  G[guild: shared skill, e.g. SRE] -.members in.-> T1
  G -.members in.-> T2
  TF[task force: temporary, cross-team] -.borrows from.-> T1
  TF -.borrows from.-> T2
```

## The building blocks

| Block | Lifetime | Purpose | Owns code? |
|---|---|---|---|
| Team | Permanent | One customer-facing goal; every engineer belongs to exactly one | Yes |
| Guild | Semi-permanent | Share knowledge across teams (mobile, DBAs, SRE, testing) | Usually no |
| Task force | Fixed time frame | Cross-team work too big for a guild, e.g. shared test infra | Hands off after |
| Tribe | Optional | Group nearby teams for alignment as the org grows | No |

A team is about 5–10 people and splits when not everyone can contribute to shared goals. A guild lead coordinates and drives cross-team work, but members do that work inside their own team's priorities. A task force works full time, then disbands, or becomes a team if the work proves long-lasting.

## Why not a central SRE team?

This model argues against a central SRE group acting as internal consultants. It sits further from customers, and like outside consultants it lacks the product team's context. Shared tooling can be built by a task force and kept up by the SRE guild. Security is the exception that makes sense to centralize: it must be uniform and is hard to train generalists for.

## Horizontal and vertical teams

Another split pairs long-lived horizontal teams that serve everyone (pricing, market connectivity) with vertical teams that solve the most urgent local problems end to end ([source](https://newsletter.pragmaticengineer.com/p/optiver)). Vertical teams work on short-term problems but are not temporary.

> [!quote]
> Any organization that designs a system (defined broadly) will produce a design whose structure is a copy of the organization's communication structure.

That is Conway's Law. Keep everyone building the same subsystem in the same group.

Related: [[centralize-or-distribute|Centralize or Distribute]], [[onboarding-experienced-engineers|Onboarding Experienced Engineers]].

## Sources

- [My Ideal Engineering Organization](https://www.pseudofreedom.com/p/my-ideal-engineering-organization)
- [Software engineering at a proprietary trading company](https://newsletter.pragmaticengineer.com/p/optiver)
