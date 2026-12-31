---
title: Security
tags: [security, hub]
date: 2026-10-26
description: How a client obtains limited access for a resource owner, and how a protected server checks the token it receives.
---

These notes cover how an app gets permission to call an API for someone, and how the API checks that permission. The short version: the user approves, a separate server hands out a token, and the API checks that token on every request. Nobody shares a password with the API.

```mermaid
flowchart LR
  Owner[User approves] --> Client[App asks for access]
  Client --> Authz[Authorization server issues a token]
  Authz --> Api[API checks the token]
```

## Who are you vs what may you do

Two questions get mixed up a lot:

- **Authentication**: who is this? Logging in answers it.
- **Authorization**: what may they do? A token with limited permissions answers it.

Single sign-on (SSO) means you log in once and reuse that login across apps. Each app still starts its own session and enforces its own rules.

OAuth 2.0 handles authorization. It has four roles and a browser redirect that ends with an access token. OpenID Connect adds login on top, with an ID token that tells the app who signed in. Keep the two tokens apart: the access token goes to the API, and the ID token stays with the app.

- [[OAuth and SSO]]: the four roles, the authorization-code flow, and OpenID Connect

## Tool servers for agents

A remote MCP tool server is just another API that checks tokens. The twist is that the client may never have met the server before. So the server says where its tokens come from, and the client asks for a token made for that one server. A token made for a different server must be rejected.

- [[MCP Authorization]]: discovery, tokens bound to one server, and asking for more permission later

Read [[OAuth and SSO]] first. [[MCP Authorization]] uses the same roles and adds the discovery and audience checks.

## Autonomous agent credentials and governance

Long-running agents run without a human clicking every prompt, so they need short-lived workload credentials and deterministic policy enforcement.

- [[agent-credential-brokering|Agent Credential Brokering]]: host-side secret gateways, SPIFFE, OIDC/STS, and run-scoped attribution
- [[local-agent-governance|Local Agent Governance]]: OPA/Cedar policy engines, Landlock/Bubblewrap/Seatbelt sandboxes, and append-only audit logs

## Sources

- [RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749.html)
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
- [MCP specification: Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/index)
