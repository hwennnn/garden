---
title: MCP Authorization
tags: [security]
date: 2026-10-26
description: How an HTTP MCP server acts as a resource server, discovers an authorization server, and accepts only a token minted for itself.
---

MCP authorization is how a remote tool server checks that an agent's call was approved. For HTTP connections, the [Model Context Protocol spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/index) reuses OAuth rather than inventing its own system. It is optional, but if an HTTP server does it, it should follow the spec. A local server that talks over standard input and output skips all of this and reads credentials from its environment.

## Roles

The OAuth roles map straight across:

- **MCP server** = resource server. It accepts requests that carry access tokens.
- **MCP client** = OAuth client. It makes requests for the user.
- **Authorization server** talks to the user when needed and issues tokens for the MCP server. It can run alongside the MCP server or be a separate service.

The client and server may never have met, so finding the authorization server is part of the protocol.

## The flow

```mermaid
sequenceDiagram
  participant C as MCP client
  participant M as MCP server
  participant A as Authorization server
  C->>M: request with no token
  M-->>C: 401 + where to find its metadata
  C->>M: fetch protected-resource metadata
  M-->>C: which authorization server to use
  C->>A: fetch authorization-server metadata
  Note over C,A: get a client ID, user approves in the browser
  A-->>C: code + iss
  Note over C,M: client checks iss matches the saved issuer
  C->>A: code + PKCE verifier + resource
  A-->>C: access token
  C->>M: request with Bearer token
```

1. **Discovery.** The MCP server must publish OAuth protected-resource metadata, and the client must use it to find the authorization server. The authorization server must publish OAuth server metadata or OpenID Connect discovery, and the client must handle both.
2. **Client ID.** The client gets an ID through a client ID metadata document, a pre-registered ID, or dynamic client registration. Dynamic registration is deprecated and kept only for servers that don't support the metadata document.
3. **Issuer check.** Before the redirect, the client saves the issuer from the server's metadata next to its PKCE code verifier. When the code comes back, it compares the `iss` value with the saved issuer. On a mismatch it doesn't send the code anywhere.
4. **One server per token.** The client sends a `resource` parameter, set to the MCP server's URI (for example `https://mcp.example.com`), on both the authorization and token requests. The token is for that server only.
5. **Calls.** Every request carries `Authorization: Bearer <token>`. The token never goes in the query string.

## What the server checks

- The token is valid and was issued for **this** server. It must not accept or pass on any other token.
- Missing or invalid token: **401**. Valid token without enough scope: **403**.
- The `WWW-Authenticate` header can list the scopes the operation needs, for example `scope="files:write"`.

## Asking for more permission later

The client should ask only for the scopes it needs. When a call fails with `insufficient_scope`, it does a **step-up**: request a new token with the old scopes plus the new ones, then retry a few times at most. If it still fails, treat it as a permanent failure.

> [!important]
> Refresh tokens are optional. The authorization server decides whether to issue one, and if it does, the client must keep it secret both in transit and in storage.

## Sources

- [MCP specification: Authorization (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/index)
- [RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749.html)
