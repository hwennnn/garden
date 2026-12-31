---
title: Tool Engineering
description: How to design agent tool schemas, handle tool discovery at scale, shape token-efficient outputs, and return actionable error feedback.
tags: [ai-infra, agents, tools]
date: 2027-01-01
---

**Tool engineering** is designing the interface between a language model and external actions—schemas, discovery, return payloads, and errors—so the model calls the right tool with valid arguments on the first try. A thin wrapper around a raw REST API usually fails: models waste tokens guessing undocumented parameters, drown in 40 KB JSON responses, and retry broken calls in loops.

## Tool schemas as prompts

Every tool name, parameter name, type, and description sits inside the model's prompt. Treat the schema like API design for a reader who cannot inspect your source code ([Anthropic: Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)):

- **Prefer coarse-grained workflow tools over tiny CRUD wrappers.** Combining `list_users` + `list_orders` + `get_shipping_status` into `get_customer_order_status(customer_email)` saves three round-trips and keeps intermediate IDs out of context.
- **Flatten parameters and use enums.** Deeply nested JSON objects cause more schema errors than flat primitives. Replace free-form strings like `sort: string` with `enum: ["newest", "oldest", "price_asc"]`.
- **Use unambiguous names and examples.** Name parameters `start_date_iso` (with description `YYYY-MM-DD, e.g. 2026-11-01`) instead of `from`. Include default values and units (`timeout_ms`, not `timeout`).
- **Make bad calls impossible (poka-yoke).** If a tool only accepts relative repo paths, enforce that in the schema and validate before execution rather than hoping the prompt prevents `../`.

## Tool discovery at scale

Loading 100+ tool schemas into the system prompt burns 15,000–30,000 tokens before the user says a word and causes tool-selection confusion because similar descriptions compete in attention (see [[context-management|Context Management]]).

```mermaid
flowchart LR
    A[User task] --> B{Tool count}
    B -->|1 to 15 tools| C[Static schema list in system prompt]
    B -->|15 to 200+ tools| D[Deferred discovery: search_tools or router]
    D --> E[Load only matching schemas on demand]
    E --> F[Execute tool]
```

Three patterns keep discovery accurate when an agent has dozens of integrations:

1. **Deferred tool search.** Keep a tiny `search_tools(query)` meta-tool in the base prompt and load matching tool schemas only when the model asks for them ([Claude Tool Search](https://platform.claude.com/docs/en/agent-sdk/tool-search)).
2. **Progressive disclosure via skills.** Group related tools behind a short domain description; load the full workflow instructions only when that domain is triggered (see [[agent-skills|Agent Skills]]).
3. **Code-mode execution.** Expose a typed SDK or CLI inside a sandbox instead of dozens of JSON tools, so the model composes calls, loops, and filters in code before returning a compact result (see [[tool-publishing|Tool Publishing]]).

## Output representation

Raw API responses are built for software, not token budgets. A single GitHub issue JSON blob carries dozens of avatar URLs, node IDs, and empty fields that pollute context and trigger [[context-rot-and-attention-dilution|attention dilution]].

- **Strip noise, keep semantic identifiers.** Return human-readable slugs (`repo: "hwennnn/garden"`, `pr: 42`) alongside or instead of opaque UUIDs, which models frequently mistype across turns.
- **Paginate and spill large outputs.** Cap inline tool output (for example, 4–8 KB or 100 lines). For logs, keep the head and tail (where errors live), write the full payload to a file, and return the path plus line count so the agent can `grep` or slice it.
- **Return compact structured text.** Markdown tables or concise key-value blocks often use 30%–50% fewer tokens than pretty-printed JSON while staying easier for models to scan.

## Actionable error feedback

A generic `500 Internal Server Error` or a 60-line Python traceback gives the model no recovery path, so it retries the exact same broken call.

Compare two error responses for the same bad call:

```json
{"error": "ValidationError: invalid field 'date'"}
```

```json
{
  "error_code": "INVALID_ARGUMENT",
  "retryable": true,
  "message": "Parameter 'start_date_iso' must be YYYY-MM-DD (got '11/01/2026').",
  "hint": "Pass '2026-11-01'. Allowed range: 2020-01-01 to 2027-01-01."
}
```

Distinguish **retryable input errors** (bad format, missing required field—tell the model the exact fix), **transient failures** (rate limit, timeout—let the harness backoff rather than the model), and **terminal failures** (permission denied, resource missing—tell the model not to retry and suggest the next valid action). Repeated failures of the same class are a signal to [[agent-planning-and-replanning|replan]].

> [!important]
> Spend as much effort tuning tool descriptions, output truncation, and error messages as you spend on the system prompt. Most "model reasoning failures" in tool-using agents are actually ambiguous schemas or uninformative tool errors.

## Sources

- [Writing effective tools for AI agents (Anthropic)](https://www.anthropic.com/engineering/writing-tools-for-agents)
- [Tool Search (Anthropic Docs)](https://platform.claude.com/docs/en/agent-sdk/tool-search)
- [Tool Publishing (OpenAPI bindings and permissions)](./tool-publishing.md)
