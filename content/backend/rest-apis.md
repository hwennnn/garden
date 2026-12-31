---
title: REST APIs
tags: [backend]
date: 2026-10-26
description: HTTP methods are safe when they only read, and idempotent when repeating them leaves the intended server effect unchanged.
---

An HTTP method tells the server what the client means to do. Each method has three properties that decide how clients, browsers and caches treat it: whether it is **safe**, **idempotent** and **cacheable**.

These are promises your API makes, not rules the server enforces. If your `GET` handler charges a card, nothing stops it. It just breaks every client that trusted the promise.

| Method | Safe | Idempotent | Cacheable |
|---|---|---|---|
| `GET`, `HEAD`, `QUERY` | yes | yes | yes |
| `OPTIONS`, `TRACE` | yes | yes | no |
| `PUT`, `DELETE` | no | yes | no |
| `POST`, `PATCH` | no | no | only with freshness info and a matching `Content-Location` |
| `CONNECT` | no | no | no |

## Safe: it only reads

A method is safe when it doesn't change server state. Every safe method is also idempotent, but not the other way round: `PUT` changes state and is still idempotent.

Logging a request or bumping a view counter is fine, because the client didn't ask for that change. Browsers and crawlers count on this. They prefetch and retry `GET` links freely, so a `GET /redeem-voucher` link can redeem the voucher before anyone clicks it.

## Idempotent: repeating it changes nothing more

A method is idempotent when sending the same request many times has the same intended effect as sending it once.

- `PUT` replaces the resource with the request body. Sending the same body again leaves the same result.
- `DELETE` removes the resource. The first call may return `200` and the second `404`, but the server state, "this is gone", is the same.
- `POST` often creates something, so repeating it creates another one.
- `PATCH` depends on the handler. "Set `name` to Ada" can be repeated safely. "Add 10 to `balance`" adds 10 again on every retry.

"Same request" matters: a retry with a different body is a different request.

## Making POST safe to retry

Say a client sends `POST /orders`, the server creates the order, and the response is lost. The client retries and you now have two orders.

The fix is an [[Idempotency|idempotency key]]. The client sends a unique key with the request. The server stores the key in the same transaction as the order. On a retry with the same key, it returns the original order instead of creating a new one.

Two edge cases have their own status codes. If the same key arrives with a different body, the server rejects it with `422 Unprocessable Content`. If a retry arrives while the first request is still running, it gets `409 Conflict`.

> [!important]
> Retries are only correct when the method is idempotent or the server dedupes with a key. Never let a client auto-retry a plain `POST`.

## Caching

A cacheable response can be stored and served again to later requests, for example by a [[CDN]]. Be careful when the response depends on who is asking: if the cache key leaves out the user, the next caller gets someone else's page.

## Sources

- [MDN: safe HTTP methods](https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP)
- [MDN: idempotent](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent)
- [MDN: HTTP request methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods)
- [IETF: The Idempotency-Key HTTP header field](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/)
