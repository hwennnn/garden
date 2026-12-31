---
title: LLM Observability
tags: [ai-infra]
date: 2026-10-26
description: "One trace joins retrieval, model calls, tools, and the terminal outcome, and cost is counted per success."
---

LLM observability means tracing what a model-powered app did for each user task: what it retrieved, which models and tools it called, what it cost, and whether the task succeeded. It starts from the task, not the hardware, because a healthy GPU and a fast model call can still give a stale or wrong answer.

```mermaid
flowchart LR
  Task[task] --> Retrieve[retrieve]
  Retrieve --> Model[model]
  Model --> Tool[tool]
  Tool --> Outcome[outcome]
```

For the full event-sourced storage and ingestion architecture—events vs spans, Postgres vs ClickHouse + S3 content-addressed blobs, tail sampling, and debugging browser runs—see [[agent-tracing-architecture|Agent Tracing Architecture]] and [[agent-trace-ingestion-sampling-and-debugging|Agent Trace Ingestion, Sampling, and Debugging]].

## One trace

Give the task one id when it is accepted, and hang every stage from it: retrieval, each model call, each tool call, a repair, and the terminal outcome. Child spans may add timings and counts. They do not rewrite the id, the policy version, or the budget that was reserved. A retry is another span, not an edit of the first attempt.

Record versions, token counts, how the task ended, and ids that point to stored data. Leave prompts, retrieved passages, tool arguments, and secrets out of the default export. A label with unbounded values, such as a raw error string or a document id, belongs in a sampled trace, not on a metric. Generative-AI semantic conventions have moved and keep moving. Pin the convention version you emit rather than freezing an experimental field name into a product contract.

Keep the questions apart. Latency of a stage is not task success. Retrieval recall is not grounding. A rise in refusals on one route is not the same event as a rise in cost. [[Evaluation]] defines the quality checks, and [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]] turns these traces into online checks and golden datasets. [[Multi-tenant Agent Runtime]] already treats uptime and evaluations as different questions that should share a run id.

## Cost and routing

Attribute charges to the task, including failed and repeated attempts. Cost per successful task divides that sum by the number of tasks that met the success rule. Dividing by attempts instead hides a path that fails more often.

### Prompt caching

A prompt cache reuses a **prefix**: the identical bytes at the start of a request, up to a cache breakpoint. It can't reuse a matching paragraph in the middle. Using the prices in one published writeup, a cache write costs 1.25× the normal input price, a read costs 0.1×, and an unused entry expires after five minutes.

**Example: an AI code reviewer.** Every review started with the same tool definitions and agent prompt. But the only breakpoint sat after a block that also held the working directory and the date, so no repository could reuse another's cache. Splitting the stable part onto its own breakpoint, with nothing repo-specific before it, turned the first call of each review into a cache read.

Before that work, about three quarters of the bill was cache writes and reads, because every call resent the whole conversation. Cutting calls, then testing cheaper models and lower effort, brought the average review cost down 68 percent. About 40 percent of the savings came from changes to the reviewer's code, and the rest from model and effort choices. The median review went from 4 minutes 9 seconds to 1 minute 32 seconds.

A cheaper route that misses the task still fails, so check quality after each cut.

Routing is a policy over paths that are still eligible: capability, data the path may see, deadline, and remaining budget. A transient fault can try another healthy path inside that same deadline and budget. A permission denial does not. [[Agent Harness]] owns the loop that enforces the budget. [[Durable Runs]] owns the effect that must not be repeated blindly.

### Levers at fleet scale

A large engineering team running coding agents across its company reported the same levers:

- **Model choice.** Pick models on a quality-vs-cost curve, tested on real pull requests. Subagents default to a cheaper model; the main model plans and checks.
- **Context size.** Compact at 400k tokens even with a 1M-token window, and default reasoning effort to medium.
- **Cache lifetime.** A one-hour cache entry costs 2× to write instead of 1.25×, but people often leave sessions idle longer than five minutes. So interactive sessions use one hour, and short subagents keep five minutes.
- **Tool schemas.** Loading every MCP tool schema added about 50K–70K tokens per session. Resolving tools on demand removed that.
- **Scripts over turns.** Running a polling loop as a script instead of model turns cut token use by more than half.

For turning these traces into regression datasets and continuous improvements, see [[trace-to-eval-pipeline|Trace-to-Eval Pipeline]]. For storing and querying traces at volume, see [[otel-trace-ingestion|OpenTelemetry Trace Ingestion]], [[trajectories-as-data|Agent Trajectories as Data]], and [[clickhouse-trace-schema|ClickHouse Schema for Traces]].

## Sources

- [Cutting an inference bill by 68%](https://blog.cloudflare.com/obsessive-inference-optimization/)
- [Reviewer cost](https://x.com/Cloudflare/status/2112280767308918908)
- [GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai)
- [GenAI semantic conventions repository](https://github.com/open-telemetry/semantic-conventions-genai)
- [Running a software factory efficiently at scale](https://x.com/UberEng/status/2093444169037762840)
- [Software-factory cost levers](https://x.com/astaxie/status/2094037954180317186)
