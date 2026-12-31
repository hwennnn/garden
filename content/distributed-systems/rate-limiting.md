---
title: Rate Limiting
tags: [distributed-systems]
date: 2026-10-26
description: A server tells a client to slow down with 429, and a token bucket is one way to decide when the tokens are gone.
---

Rate limiting means a server refuses requests from a caller who sent too many too fast. The standard reply is HTTP **429 Too Many Requests**, defined in RFC 6585. It protects shared capacity, so one noisy client can't slow everyone else down.

## What the RFC says

- The response should explain the limit, and it may include `Retry-After` saying how long to wait.
- Caches must not store a 429. Otherwise one caller's refusal would be served to everyone.
- How to count is up to the server: per resource, across one server, or across a group of servers.
- How to identify the caller is also up to the server: an API key, a login, a cookie. An IP address is one option, not the definition of a user.

## Token bucket

A **token bucket** is a common way to count. The bucket holds up to a maximum number of tokens and gets refilled on a timer. Each request takes one token. No token, no request.

```mermaid
flowchart LR
  Refill[refill timer] -->|adds tokens| B[(bucket)]
  Req[request] --> Check{token left?}
  B --- Check
  Check -->|yes, take one| OK[serve]
  Check -->|no| R[429]
```

Say the bucket holds 10 tokens and gets 1 token per second. A client can burst 10 requests at once, then gets about one per second after that. Bursts are allowed; the long-run rate is capped.

## Example: Envoy's local rate limit

Envoy's local rate limit filter is a token bucket set by `max_tokens`, `tokens_per_fill` and `fill_interval`. When the bucket is empty it returns 429 (you can change the status) and adds an `x-envoy-ratelimited` response header.

- **Shared or per connection.** By default the bucket is shared by the whole Envoy process. A setting gives each downstream connection its own bucket instead. Either way, ten Envoy processes means ten separate limits, not one.
- **Retry-After.** This is off by default. With `enable_retry_after_header` on, Envoy sets `Retry-After` to the seconds until the next token, at least one second. It won't overwrite a `Retry-After` you configured yourself, and it doesn't add one to a 429 that came from the upstream service.

## Check and spend in one step

Reading the remaining count, deciding, and then writing is two steps. Two requests can both see the last token and both go through ([[Locking]]). Taking the token and deciding must be one atomic update.

Put the check in front of the expensive work. A 429 sent after the work is done has already spent the capacity you meant to protect.

A client that retries right after a 429 just burns the next tokens. Wait for `Retry-After` when the server sends it, and back off when it doesn't.

> [!important]
> A limit only covers the traffic that updates the same counter. If several servers each keep their own bucket, you have several limits.

Related: [[remote-calls-and-deadlines|Remote Calls and Deadlines]], [[CDN]].

## Sources

- [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585)
- [Envoy local rate limit](https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/local_rate_limit_filter)
