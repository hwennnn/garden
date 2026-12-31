---
title: Request Path
description: What happens between typing a URL and seeing a page, where latency goes, and which layer proves which identity.
tags: [os-networking]
date: 2026-10-26
---

When you type a URL and press Enter, the browser goes through six stages before you see a page. Proxies, CDNs and load balancers can step in at almost every one.

```mermaid
flowchart LR
  P[Parse URL] --> R[Resolve DNS] --> C[Connect<br/>TCP + TLS] --> Q[Send request] --> S[Server responds] --> B[Browser renders]
```

1. **Parse**: split scheme, host, port, path, query, and fragment. Check HSTS (a rule that forces HTTPS for the site), the local cache, and service workers.
2. **Resolve**: DNS maps the host to IP addresses, via browser cache, OS cache, router, recursive resolver, root, TLD, and authoritative servers.
3. **Connect**: TCP handshakes, TLS negotiates keys and verifies the certificate; HTTP/3 combines transport and crypto setup in QUIC ([[tcp-and-udp|TCP and UDP]], [[http-versions|HTTP Versions]]).
4. **Request**: send method, path, headers, cookies, tokens, and body. A CDN, web application firewall (WAF), rate limiter, or router may answer or redirect first.
5. **Respond**: the server validates, runs logic, reads cache or database, and returns status, headers, and body.
6. **Render**: the browser parses HTML, fetches linked assets, runs JavaScript, and paints the page.

## Common questions

| Question | Short answer |
|---|---|
| Does DNS care where I am? | The resolver doesn't have to be near you, but it helps, and CDNs answer with servers close to the resolver |
| Keep connections open or not? | Open connections skip repeat handshakes; short ones are simpler but pay setup every time |
| What client IP does the server see? | Only the machine directly connected to it. Trust `X-Forwarded-For` or `Forwarded` only when your own infrastructure sets it |
| Encryption vs hashing? | Encryption can be reversed with a key; hashing is one-way. Store passwords with a slow salted hash, not plain SHA |
| Cookies vs tokens? | Browsers attach cookies automatically, so guard against CSRF with SameSite; tokens are sent explicitly and must be stored safely |

## Where the time goes

To find out why a page is slow, split the time into DNS, TCP connect, TLS, edge routing, server work, cache or database, transfer, and rendering. Then mark each part as one-time (the first visit's handshakes), cached, run in parallel, or repeated on every request. The repeated parts are usually where to look first. Browser dev tools show most of this split in the network tab's timing view.

> [!important]
> TLS proves the server's identity, authentication proves the user's, and authorization decides the action. They are three different controls.

Proxies, load balancers, and CDNs change the apparent client IP, TLS endpoint, headers, timeouts, body limits, and retry behavior ([[load-balancing|Load Balancing]], [[cdn|CDN]]).

## Sources

- [RFC 1034: Domain Names, Concepts and Facilities](https://www.rfc-editor.org/rfc/rfc1034)
- [RFC 1035: Domain Names, Implementation and Specification](https://www.rfc-editor.org/rfc/rfc1035)
- [RFC 8446: TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446)
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110)
- [RFC 9112: HTTP/1.1](https://www.rfc-editor.org/rfc/rfc9112)
