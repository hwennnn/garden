---
title: OAuth and SSO
tags: [security]
date: 2026-10-26
description: OAuth 2.0 delegates access through four roles and an authorization code, and OpenID Connect adds an identity layer on that protocol.
---

Authentication asks who is present. Authorization asks what that subject may do. Single sign-on is the experience of proving identity once and reusing that result across applications, so each application does not collect a password of its own. SSO is a trust setup between apps and an identity provider, not a kind of token.

OAuth 2.0 ([RFC 6749](https://www.rfc-editor.org/rfc/rfc6749.html)) lets an app get limited access to an HTTP service, either for a user who approves it or for itself. It defines four roles:

- **Resource owner**: whoever can grant access. If it's a person, they're the end-user.
- **Client**: the app making requests with the owner's permission. "Client" says nothing about where it runs (server, desktop, phone).
- **Authorization server**: authenticates the owner and issues access tokens.
- **Resource server**: hosts the protected data and accepts requests carrying tokens.

The authorization and resource servers can be the same machine or separate, and one authorization server can issue tokens for many resource servers.

The **authorization code grant** is the browser redirect flow:

1. The client sends the user's browser to the authorization endpoint with its client ID and redirect URI.
2. The user logs in at the authorization server.
3. The authorization server redirects back with a one-time **code**.
4. The client sends the code and redirect URI to the token endpoint.
5. The token endpoint returns an **access token** (and maybe a refresh token).

```mermaid
flowchart TD
  A[Client sends the browser to the authorization server] --> B[User logs in]
  B --> C[Redirect back with a one-time code]
  C --> D[Client sends the code to the token endpoint]
  D --> E[Access token, and maybe a refresh token]
  E --> F[Client calls the resource server with the access token]
```

The code is a one-time handle passed through the browser. The access token is what the client shows the resource server later. A refresh token gets new access tokens, so treat it as a secret.

[OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html) is a thin identity layer on top of OAuth 2.0. It lets the client confirm who the user is and get basic profile info in a standard way.

- The login proof is the **ID token**, and its audience is the client. The access token's audience is the resource server.
- So a successful API call with an access token does **not** prove this app completed a login.
- After validating the ID token, the client links the issuer + subject to a local account and starts its own session, which can expire on a different schedule from the provider's.

Email is just profile data. The stable user ID is the `sub` the provider assigns.

A bearer access token authorizes whoever holds it until expiry or rejection. Send it only to the resource server it was issued for, and have that server check the issuer, the audience, and the expiry. Disabling a user at the identity provider does not automatically erase every application session that was opened earlier. The application still needs a way to drop or refresh that local session.

Single sign-on puts the login check in one place. It does not move every permission decision there. Each app still validates the identity result, maps the user to its own account, and enforces its own rules on each request.

## Sources

- [RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749.html)
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
