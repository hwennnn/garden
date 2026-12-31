---
title: Frontend
description: "How browser apps hold and update state, and the habits that keep component code easy to change."
tags: [frontend, hub]
date: 2026-10-30
---

Frontend is the part of an app that runs in the browser: what users see, click and type into. Most frontend bugs come from state, the data a screen remembers and has to keep in sync as the user acts.

```mermaid
flowchart LR
  Event[user event] --> Action[action]
  Action --> Reducer[reducer]
  Reducer --> State[next state]
  State --> Render[render]
  Render --> Event
```

## Foundations

State is the first thing to get right in a component framework like React.

- [[frontend/react-local-state|React Local State]]: when piles of `useState` go wrong, and how `useReducer`, derived values and lint rules fix it

## Visual polish

Small free tools fix the details that make an app look unfinished ([source](https://x.com/thenowhereway/status/2117126193912701380)):

- [Lucide](https://lucide.dev): a consistent icon set, instead of emoji in buttons
- [Realtime Colors](https://realtimecolors.com): try a color palette on a real page layout before you commit
- [Fontjoy](https://fontjoy.com): font pairs that match
- [Haikei](https://haikei.app): SVG backgrounds and blob shapes
- [unDraw](https://undraw.co): free illustrations you can recolor
- [LottieFiles](https://lottiefiles.com): small animations, many of them free

## Going deeper

The network side of a client lives in other sections. The [[paths/frontend-engineering|Frontend Engineering roadmap]] orders those pages, from HTTP and CDNs to REST APIs and rate limits.

## Key trade-offs

- **useState vs useReducer**: `useState` for simple toggles, a reducer once several related fields change together
- **Stored vs derived**: store the smallest set of values, and calculate the rest during render

## Sources

- [Tools to make an app look finished](https://x.com/thenowhereway/status/2117126193912701380)
