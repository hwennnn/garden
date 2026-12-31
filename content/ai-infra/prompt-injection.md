---
title: Prompt Injection
description: Prompt injection is untrusted content posing as instructions; defend the trust boundary with layered controls, not wording.
tags: [ai-infra, security]
date: 2026-10-26
---

**Prompt injection** is untrusted content trying to change model behavior by presenting data as instructions. It can arrive directly from a user, or indirectly inside retrieved pages, email, files, tool results, memory, or another agent's message. It is a trust-boundary problem, not a wording problem.

```mermaid
flowchart LR
  Doc[poisoned document] --> Ctx[model context]
  Ctx --> Prop[tool proposal with customer data in a URL]
  Prop --> Gate{validate + authorize}
  Gate -->|blocked| Stop[deny]
  Gate -.missing gate.-> Out[data leaves the system]
```

## Exfiltration and contamination

**Data exfiltration** is unauthorized transfer of data to another party or location. It is often indirect: a poisoned document persuades the model to put retrieved customer data into a URL, an email, an analytics field, or a remote tool argument. **Cross-user contamination** happens when one user's data or instructions influence another user's run through shared memory, retrieval indexes, caches, files, queues, logs, or credentials.

## Controls that work together

Instruction labels help the model but do not make malicious content trusted. Combine controls:

- keep external text out of higher-priority instruction channels;
- retrieve the smallest necessary fragment, and extract structured facts where possible;
- validate downstream tool arguments against the authenticated session, as in [[structured-output|Structured Output]];
- isolate credentials and tenant state;
- gate high-impact effects behind human approval bound to the exact proposal, so a changed argument needs a new approval.

None of these makes injection impossible. Together they shrink what a successful injection can do. When a check flags injected content, block or escalate it; running the same input again will not make it safe.

Test it adversarially: identical document IDs in two tenants, cache-key collisions, resuming one tenant's checkpoint under another identity, a foreign resource ID inside a valid tool call, and logs checked for leaked bodies or secrets.

| Control | Stops | Leaves open |
|---|---|---|
| Channel separation | Data read as system policy | The model still reads the data |
| Argument validation | Foreign IDs, wrong destinations | Leaks through allowed fields |
| Tenant isolation | Cross-user contamination | Leaks within one tenant |
| Approval on the exact proposal | Silent high-impact effects | Approver fatigue |

> [!important]
> Treat every model proposal as untrusted input to your own authorization code, no matter how it was prompted.

Related: [[mcp-authorization|MCP Authorization]], [[multi-tenant-agent-runtime|Multi-tenant Agent Runtime]], [[agent-guardrails|Agent Guardrails]].

## Sources

- [OWASP LLM prompt injection prevention cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html)
- [OWASP AI agent security cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html)
