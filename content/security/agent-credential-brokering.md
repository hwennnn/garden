---
title: Agent Credential Brokering
description: Issuing short-lived, least-privilege credentials to autonomous agents using workload identity, STS token exchange, and host-side secret gateways.
tags: [security, ai-infra]
date: 2026-12-24
---

**Agent credential brokering** gives an AI agent only the exact permission it needs for one action, for a few minutes, without ever putting long-lived API keys inside its **sandbox** (the isolated container or VM where the agent runs). If you place a static API key inside an agent's environment, a single **prompt injection** (malicious instructions hidden in a webpage or file the agent reads) can trick the agent into printing or exfiltrating the key.

**Concrete example.** Instead of setting `GITHUB_TOKEN=ghp_real...` inside a coding agent's container, you give the container a fake placeholder token and route its requests through a host-side proxy. The proxy checks policy, swaps the placeholder for a real token that expires in 5 minutes (**TTL**, time-to-live) and can only push to one branch, and forwards the request—so even if the agent dumps all its environment variables, it never sees a real secret.

For OAuth user delegation to remote tool servers, see [[mcp-authorization|MCP Authorization]]. This page covers workload identity, short-lived tokens, and secret isolation for autonomous runs.

```mermaid
sequenceDiagram
  participant S as Sandbox (dummy token)
  participant G as Host Credential Broker / Proxy
  participant IdP as Workload IdP / STS
  participant API as External API
  S->>G: Request with dummy token + run_id
  G->>G: Check policy, egress allow-list, budget
  G->>IdP: Exchange attested workload identity for short-lived token
  IdP-->>G: Scoped token (TTL 5-15m, tied to agent_id)
  G->>API: Forward request with real credential
  API-->>G: Response
  G-->>S: Sanitized response (no secret headers)
```

## Four credential patterns

| Pattern | Secret lives in | Blast radius on escape | Best use |
|---|---|---|---|
| Static API key in env | Sandbox memory | Full key scope until manually rotated | Never in multi-tenant or untrusted sandboxes |
| Read-only scoped token | Sandbox memory | Read access to allowed repos/data only | Read-only coding or research sandboxes |
| Host-side injecting gateway | Host proxy outside sandbox | Only approved endpoints and methods | LLM APIs, payment/cloud APIs called from sandboxes |
| Short-lived workload identity | Brokered per session (minutes) | Single task, single tenant, expires automatically | Cloud resources, multi-agent fleets, enterprise APIs |

## Keep secrets out of the sandbox

In a sandboxed setup, give the guest only a **dummy token** and drop all direct outbound internet traffic with `nftables`. Route allowed API calls through a host-side gateway that swaps the dummy token for the real secret ([Sandboxes from 0 to 1](https://x.com/heman10x/status/2127188624735457667)).

The gateway must enforce an explicit destination allow-list and block private IP ranges (link-local metadata endpoints like `169.254.169.254`, internal VPC addresses). Otherwise a compromised guest uses the proxy for SSRF against internal services.

When an agent only needs to read code or inspect issues, issue a **read-only token** and move writes (merging PRs, deploying, billing changes) to a separate control-plane step owned by a human or verified workflow ([sandboxed factory permissions](https://x.com/pranshgupta54/status/2117232219886678236)).

## Workload identity and short-lived tokens

For cloud APIs and internal services, avoid shared static keys altogether. Use cryptographic workload attestation to mint short-lived credentials:

- **SPIFFE / SPIRE:** issues short-lived X.509 certificates or JWT SVIDs after attesting where the workload runs, letting services mutually authenticate without static passwords ([SPIFFE Overview](https://spiffe.io/docs/latest/spiffe-about/overview/)).
- **Cloud STS and Agent Workload Identity:** AWS IAM agent and workload identity (preview) binds a verifiable agent identity to an IAM role session after the host platform attests which agent, version, and session is running. Outside AWS, the workload presents the same identity as a JWT or X.509 certificate verifiable via OIDC or SPIFFE ([AWS IAM Agent and Workload Identity](https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity.html)).
- **Private tool networks:** to reach private internal MCP servers without exposing them to the public internet, authenticate over a private overlay network using short-lived OAuth app credentials ([Tailscale OAuth for private MCP](https://x.com/Tailscale/status/2119892081581682974)).

## Attribution and revocation

Bind every issued credential to three fields: **agent identity**, **tenant/user id**, and **run id**. Record those fields in CloudTrail or your audit log when the session is minted. When twenty agents share one base IAM role, identity attribution tells you which exact run touched which resource, and lets resource policies allow or deny one named agent without breaking the rest.

Keep token lifetimes short (5–15 minutes) and re-check policy before renewing. If a run is cancelled or hits a guardrail, stop renewing and let the lease expire.

> [!important]
> Never hand a sandboxed agent a long-lived write key. Keep real secrets in a host-side broker that enforces destination allow-lists and mints short-lived, run-scoped credentials.

Related: [[mcp-authorization|MCP Authorization]], [[local-agent-governance|Local Agent Governance]], [[microvm-sandbox-internals|How MicroVM Sandboxes Work]].

## Sources

- [AWS IAM: Agent and workload identity](https://docs.aws.amazon.com/IAM/latest/UserGuide/agent-workload-identity.html)
- [SPIFFE Overview](https://spiffe.io/docs/latest/spiffe-about/overview/)
- [Sandboxes from 0 to 1 (host-side key-injecting gateway)](https://x.com/heman10x/status/2127188624735457667)
- [Read-only sandbox tokens in software factories](https://x.com/pranshgupta54/status/2117232219886678236)
- [Private MCP access over Tailscale OAuth](https://x.com/Tailscale/status/2119892081581682974)
