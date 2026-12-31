---
title: Frontend Engineering Roadmap
description: "An ordered checklist of the web and API topics a frontend engineer relies on."
tags: [roadmap, frontend]
date: 2026-10-28
---

Frontend engineering is building what users see and touch in the browser. This roadmap covers component state in the browser and the network and API side a client depends on.

## Fundamentals

How a page gets from a server to the screen.

- [ ] [[os-networking/tcp-and-udp|TCP and UDP]]: what a browser connection sits on
- [ ] [[os-networking/http-versions|HTTP Versions]]: multiplexing, head-of-line blocking, and QUIC
- [ ] [[os-networking/request-path|Request Path]]: DNS, TLS, and every hop of a page load
- [ ] [[distributed-systems/cdn|CDN]]: why static assets load from nearby
- [ ] [[dsa/hash-maps|Hash Maps]]: the structure behind most client-side state lookups
- [ ] [[frontend/react-local-state|React Local State]]: keeping component state small, derived and in sync

## Core

Talking to the backend.

- [ ] [[backend/rest-apis|REST APIs]]: the shape of most calls a client makes
- [ ] [[backend/grpc|gRPC]]: typed APIs and how browsers reach them
- [ ] [[security/oauth-and-sso|OAuth and SSO]]: login flows a client has to drive
- [ ] [[backend/idempotency|Idempotency]]: why a double-clicked button must not charge twice

## Advanced

When the client meets scale.

- [ ] [[distributed-systems/rate-limiting|Rate Limiting]]: what a 429 means and how to back off
- [ ] [[system-design/cache-stampede-and-degradation|Cache Stampede and Degradation]]: graceful fallbacks a UI should expect

## UI design, layout, and building with agents

How to keep interfaces clean, fast, and visually finished when coding with AI agents.

- [ ] [[ai-infra/design-md|DESIGN.md]]: locking colors, typography, spacing, and "don't" rules into tokens
- [ ] [[frontend/ai-ui-design-workflows|Designing Polished UIs with Agents]]: real icons/palettes/fonts, modular section builds, and visual checks
- [ ] [[frontend/react-local-state|React Local State]]: using `useReducer` and lint rules to stop piles of uncoordinated `useState`
- [ ] [[frontend/dom-reflow-and-text-layout|DOM Reflow and Pure-JS Text Layout]]: avoiding layout thrashing in variable-height virtual lists with pure-JS text measurement

**Hands-on project — Token-driven modular landing page:** Create a `DESIGN.md` with hex colors, spacing tokens, a Lucide icon rule, and a paired font scale. Build a 4-section landing page one module at a time, moving any multi-field interactive widget to `useReducer`, and verify desktop and mobile screenshots.

**You're done when:** Every component uses your `DESIGN.md` tokens with zero emoji placeholders, desktop and mobile screenshots pass without overflow or clipping, and complex interactive state lives in a reducer with tests.
