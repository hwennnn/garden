---
title: Temporal Agent Workflows
description: Running an agent loop as deterministic orchestration with activities, heartbeats, Continue-As-New, and approval signals.
tags: [ai-infra, distributed-systems]
date: 2026-12-24
---

A **Temporal agent workflow** runs an [[agent-harness|agent loop]] on top of **Temporal**, a durable workflow engine that automatically saves every step to an event log and replays it after a crash. In Temporal, the **workflow** is deterministic coordination code (the loop, budgets, and stop rules), while **activities** are the retryable units of external work (like calling an LLM or running a tool).

**Concrete example.** Suppose an agent drafts a refund, pauses for a manager's approval, and then calls Stripe. With Temporal, the workflow parks on an approval **signal** (an external message sent to a waiting workflow) for hours or days using zero worker RAM; when the manager clicks Approve, Temporal resumes the workflow and runs the Stripe activity with a unique idempotency key.

This is an engine-backed implementation of [[durable-runs|Durable Runs]]. [[dynamic-workflows|Dynamic Agent Workflows]] covers how tasks split; durability covers what survives crashes and deploys.

## The durable loop

Keep the goal, step counter, pending action, and stop rules in workflow state. Call the model in an activity, validate its proposed tool call, run each tool in its own activity, and feed recorded results into the next turn.

```mermaid
flowchart TD
  S[Workflow state and budget] --> M[Model activity]
  M --> V[Validate proposed tool call]
  V --> D{Side effect?}
  D -->|yes| P[Park and wait for signal]
  U[Authorized approval signal] --> P
  P -->|approved| T[Tool activity + heartbeat]
  P -->|denied| E[Stop or return denial]
  D -->|no| T
  T --> R[Record result reference]
  R --> H{History near limit?}
  H -->|yes| CAN[Continue-As-New with checkpoint]
  H -->|no| C{Done or budget reached?}
  C -->|no| S
  C -->|yes| E
```

During replay, the workflow reads the recorded model response from Event History instead of calling the model again. That lets a nondeterministic LLM drive deterministic orchestration ([workflow determinism](https://docs.temporal.io/workflow-definition)).

## Worked example: resumable loop with approval

```python
@workflow.defn
class AgentWorkflow:
    def __init__(self) -> None:
        self.decisions: dict[str, bool] = {}

    @workflow.signal
    def approve(self, op_id: str, ok: bool) -> None:
        self.decisions[op_id] = ok

    @workflow.run
    async def run(self, state: dict) -> dict:
        while state["step"] < state["max_steps"]:
            plan = await workflow.execute_activity(
                call_model, state, start_to_close_timeout=timedelta(seconds=60)
            )
            if plan["done"]:
                return plan
            op_id = f"{workflow.info().workflow_id}:{state['step']}"
            if plan["needs_approval"]:
                await workflow.wait_condition(lambda: op_id in self.decisions)
                if not self.decisions[op_id]:
                    return {"status": "denied", "op_id": op_id}
            state["last_result"] = await workflow.execute_activity(
                run_tool, (op_id, plan["call"]),
                start_to_close_timeout=timedelta(minutes=5),
                heartbeat_timeout=timedelta(seconds=30),
            )
            state["step"] += 1
            if workflow.info().is_continue_as_new_suggested():
                workflow.continue_as_new(state)
        return {"status": "budget_exhausted"}
```

Trace what happens if the worker pod dies while `run_tool` is halfway done. Temporal stops receiving heartbeats, fails the attempt after 30 seconds, and schedules a retry on a healthy worker with the same `op_id`. Because `op_id` is deterministic from workflow id and step number, `run_tool` passes it as an idempotency key to the destination API.

## Activities, heartbeats, and deploy drains

Network requests, model calls, and shell tools belong in activities, not workflow code. Keep activity boundaries small: one model call or one tool call per activity gives clean recovery points ([activity design](https://docs.temporal.io/activities)).

For tools that run for minutes (builds, test suites, browser renders), send periodic **heartbeats** with checkpoint details. Heartbeat timeouts detect stuck workers in seconds instead of waiting for a long execution timeout, and the next retry reads the last heartbeat payload to resume where it stopped ([long-running activity pattern](https://docs.temporal.io/design-patterns/long-running-activity)).

During a deploy, configure a **graceful shutdown** window on the worker. The worker stops polling new tasks, lets in-flight activities check for shutdown and flush a final heartbeat, and exits cleanly so the next worker resumes without losing progress ([worker shutdown](https://docs.temporal.io/encyclopedia/workers/worker-shutdown.md)).

## History limits and Continue-As-New

A long-horizon agent running for days can generate tens of thousands of history events, slowing replay and hitting Temporal's Event History limits. Store bulk tool outputs outside workflow history (object store or database) and return only small pointers ([system limits](https://docs.temporal.io/cloud/limits)).

When history grows large, call **Continue-As-New** with a compact checkpoint of workflow state. Temporal closes the current run and starts a fresh Run ID under the same Workflow ID with an empty Event History. This also gives a clean boundary for deploying new workflow code without replay versioning conflicts ([Continue-As-New](https://docs.temporal.io/workflow-execution/continue-as-new)).

## Safe tool retries and approval signals

Pass a stable operation key on every retry of a side-effecting tool, and reconcile if the call succeeded just before the worker died ([idempotent requests](https://docs.stripe.com/api/idempotent_requests)).

For human-in-the-loop gates, save the exact pending operation before calling `wait_condition`. An authorized service sends a signal carrying the decision and `op_id`, waking the workflow even hours or days later ([message passing](https://docs.temporal.io/develop/python/message-passing)).

> [!important]
> Durable orchestration preserves recorded history, not external transactions. Every side-effecting activity still needs a deterministic operation key, and every multi-day loop needs Continue-As-New.

## Sources

- [Temporal: Workflow determinism](https://docs.temporal.io/workflow-definition)
- [Temporal: Activity design](https://docs.temporal.io/activities)
- [Temporal: Long-running activity pattern](https://docs.temporal.io/design-patterns/long-running-activity)
- [Temporal: Continue-As-New](https://docs.temporal.io/workflow-execution/continue-as-new)
- [Temporal: Worker shutdown behavior](https://docs.temporal.io/encyclopedia/workers/worker-shutdown.md)
- [Temporal: Cloud system limits](https://docs.temporal.io/cloud/limits)
- [Temporal: Message passing (Python SDK)](https://docs.temporal.io/develop/python/message-passing)
- [Stripe: Idempotent requests](https://docs.stripe.com/api/idempotent_requests)
