---
title: Headless E2E Tests with Digital Twins
description: Test user-level behavior through a programmatic control surface, against stateful fake copies of every outside service, so agent-written changes are hard to break production with.
tags: [engineering-practice]
date: 2026-12-01
---

A **digital twin** is a working fake of an outside service your app talks to, such as a payments API, a chat tool or an email provider. Pair twins with **headless end-to-end tests**, which drive the product through code instead of the UI, and you get tests that check what users actually see, in a setup that behaves like production but never depends on the real outside services.

One team that lets agents write most of its code calls this its biggest enabler. Its argument: current agents rarely get small local logic wrong, so unit tests catch little. What breaks production is behavior across the whole product, so test that.

## How it fits together

```mermaid
flowchart LR
  T[test] -->|seed state| Twin[twin server: payments, chat, email routes]
  T -->|drive product in code| App[app under test]
  App -->|base URLs swapped to twin| Twin
  T -->|assert user-level result| App
```

- **Headless control.** Give the product an API or command interface that does what a user would do. UI tests are still needed, but they are slower and flakier, so keep most coverage headless.
- **One twin server per test.** In their setup this is a small FastAPI web server that copies the API routes of every service they integrate with, for example `/slack/messages/...`. During tests the app swaps its base URLs to point at it.
- **Seeded and stateful.** Each test seeds the state it needs. The twin keeps state, so a message you send shows up later in its search endpoint, just like the real service.

## Why bother?

Real integrations are where tests get flaky: an OAuth login flow that times out, or a race with a payment provider's webhooks. A twin you control makes those cases deterministic and repeatable. The team says building the twins took about a day, mostly by handing the description above to coding agents.

### Twin vs mock

- **Mock:** returns a canned answer for one call; it knows nothing about earlier calls.
- **Twin:** a whole fake service with memory, so multi-step flows behave like the real thing.

> [!important]
> Test behavior the user would notice, in an environment that is both deterministic and realistic. A mock that only echoes what you told it can't fail ([[tests-that-guard-nothing|Tests That Guard Nothing]]).

Related: [[verification|Verification]], [[checks-that-can-fail|Checks That Can Fail]], [[software-factory|Software Factory]].

## Sources

- [Headless e2e tests with digital twins](https://x.com/peter_albert_/status/2127679990468669698)
