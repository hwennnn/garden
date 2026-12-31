---
title: Tool Publishing
description: How an HTTP API becomes an agent tool, step by step, and why permission is checked again right before each call.
tags: [ai-infra, security]
date: 2026-10-26
---

Tool publishing turns an HTTP API, usually described by an OpenAPI document, into tools an agent may call. Each tool is a **binding**: one API operation plus the rules around it, such as which credential it uses, which inputs are allowed, its timeout, whether it changes anything, and how much quota it costs.

A binding moves through stages, and each stage has a check.

```mermaid
flowchart LR
  I[Ingested] --> R[Reviewed] --> B[Bound] --> S[Staging] --> P[Production] --> D[Deprecated]
```

| Stage | Check before moving on | If it fails |
|---|---|---|
| Ingested | Valid OpenAPI 3.1, an owner, a fixed snapshot of the spec | Reject and keep the error report |
| Bound | Allowed operations, allowed inputs, credential, timeout | Turn off the binding, keep the spec |
| Staging | Tests and evals pass on sandbox traffic | Point back to the previous version |
| Deprecated | A replacement, a list of users, a sunset date | No new bindings after that date |

Going live means pointing a name like `production` at one fixed binding version. Rolling back means pointing it at the old one.

For designing the model-facing interface—schemas, tool discovery at scale, output shaping, and actionable error feedback—see [[tool-engineering|Tool Engineering]].

## Reading the spec safely

An OpenAPI file can pull in other files with `$ref`, and those can point anywhere.

- Follow references only within limits: allowed schemes, a size cap, a depth cap, a time cap. Reject loops. Save the result as one fixed snapshot.
- Check every URL and every redirect. Block private, loopback, link-local and cloud metadata addresses. Check again after each redirect, so a name that looked safe cannot be re-pointed at an internal address (**DNS rebinding**).
- Leave free-form headers and URLs out of the tool, even if the API accepts them.

## Check permission at call time

Approving a tool once does not mean every call is allowed. When the agent is about to call it, the arguments are finally known, for example `tenant-42/projects/P7`. Check right then that this user and tenant may do this operation on this object, using current permissions.

Only after that, swap the user's identity for a short-lived credential that works for that one object and operation. The worker never holds a long-lived API key, and calls go out through a proxy that knows who is calling.

Three tests show it works. Each must be refused before any network call:

1. Revoke access while a call is queued.
2. Swap in another tenant's object id after the arguments are filled in.
3. Reuse another run's credential before it expires.

## Loading MCP tools on demand with code

**MCP (Model Context Protocol)** is an open standard for connecting agents to external tool servers. Connecting dozens of MCP servers and injecting every tool's JSON schema upfront can burn hundreds of thousands of tokens before the model even reads the user's request. Passing large intermediate tool results (like a 10,000-row spreadsheet) straight through the context window compounds the waste.

Exposing MCP tools as importable code on a filesystem—or behind a `search_tools` lookup with configurable detail levels—lets the model load only the schemas it needs, filter large datasets in code, and return five summary rows instead of 10,000 ([Code execution with MCP](https://www.anthropic.com/engineering/code-execution-with-mcp)). Pair this with transport-level OAuth authorization ([MCP Authorization](https://modelcontextprotocol.io/specification/2025-03-26/basic/authorization)) and explicit allow/ask/deny permission policies enforced by the runtime ([Claude permission policies](https://platform.claude.com/docs/en/managed-agents/permission-policies)).

> [!important]
> Publishing a tool is not permission to use it. Check again with the real arguments, right before the call.

Related: [[agent-infra-and-harnesses|Agent Infrastructure and Harnesses]], [[prompt-injection|Prompt Injection]], [[multi-tenant-agent-runtime|Multi-Tenant Agent Runtime]], [[agent-run-api|Agent Run API]].

## Sources

- [OpenAPI Specification 3.1.0](https://spec.openapis.org/oas/v3.1.0.html)
- [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle)
- [Code execution with MCP (Anthropic)](https://www.anthropic.com/engineering/code-execution-with-mcp)
- [MCP Authorization specification](https://modelcontextprotocol.io/specification/2025-03-26/basic/authorization)
- [Permission policies (Claude Platform Docs)](https://platform.claude.com/docs/en/managed-agents/permission-policies)
