---
title: Agent Infrastructure Gotchas
tags: [ai-infra]
date: 2026-10-26
aliases: [agent gotchas]
description: "Twelve common mistakes that come from treating the model loop as the whole system."
---

An agent is more than a model calling tools in a loop. Around that loop sit storage, queues, permissions, retries and checks, and each one fails in its own way when you treat the loop as the whole system. Here are twelve of the most common mistakes.

### The connection owns the run

**Symptom:** The client disconnects and the work is lost.

**Cause:** The socket was treated as the source of truth, but it is only a temporary view of the work.

**Fix:** Save the intent and progress on a [[Durable Runs|durable run]] that outlives any one connection.

### A valid tool call is an allowed tool call

**Symptom:** A well-formed tool call touches another customer's data or sends to the wrong place.

**Cause:** A schema check only confirms the shape of the arguments. It says nothing about permission.

**Fix:** Check the tenant, the resource and the destination again right before the action runs.

### A timeout means it failed

**Symptom:** A retry charges the card twice or sends the email twice.

**Cause:** The action may have gone through, and only the response was lost.

**Fix:** Record the outcome as unknown, then look it up by its stable operation id before trying again.

### More history gives better context

**Symptom:** Costs climb and the model ignores the rule that matters right now.

**Cause:** An ever-growing history drowns the important parts of the prompt ([[State Context and Memory]]).

**Fix:** Pick context in layers, and keep exact facts out of summaries.

### A queue makes it correct

**Symptom:** Duplicate work, lost cancels, or an old worker overwriting newer results.

**Cause:** A queue only guarantees delivery. It does not manage the run's lifecycle or make side effects safe.

**Fix:** Use conditional state changes, [[leases-and-fencing|fencing tokens]] and idempotent actions.

### Autoscaling stops overload

**Symptom:** A downstream service falls over before the new workers are ready.

**Cause:** New capacity arrives late ([[Multi-tenant Agent Runtime]]).

**Fix:** Limit what gets in with admission control, push back on producers, set quotas, and drop low-priority work.

### Healthy servers mean good answers

**Symptom:** CPU and error rates look fine, but the answers are wrong or unsupported.

**Cause:** Host metrics can't show which tools the agent picked or whether its claims hold up.

**Fix:** Evaluate the outcome and the path the agent took, not only the error rate.

### Every harness behaves the same

**Symptom:** Resume or approval quietly stops working behind an adapter.

**Cause:** Harnesses differ in how they stream, ask for permission and return files.

**Fix:** Ask each [[harness-adapters|adapter]] what it supports, and keep your own run lifecycle the same underneath.

### More data gives better grounding

**Symptom:** The model latches onto rows that have nothing to do with the question.

**Cause:** Choosing what matters was pushed into the prompt ([[Retrieval and Grounding]]).

**Fix:** Retrieve a small set of evidence, and keep track of where each piece came from.

### A citation makes a claim true

**Symptom:** A neat source id sits next to a false sentence.

**Cause:** The model wrote the id, and nothing checked it.

**Fix:** Check that the supplied source actually supports the claim, and don't trust links the model wrote.

### Every task needs an agent

**Symptom:** An open-ended loop runs even though the next step was already known.

**Cause:** Autonomy was added before a simpler design had a chance to fail.

**Fix:** Try one model call first, then retrieval, then a fixed workflow ([[Autonomy Ladder]]).

### Tweak the prompt first

**Symptom:** You change the prompt and the same wrong document still wins.

**Cause:** The first stage that went wrong was retrieval, execution or recovery, not the prompt.

**Fix:** Save the failing run, find the stage that broke, change one thing, and replay it.

> [!important]
> Most of these come down to one rule: the model proposes, and your own code checks and records what actually happened.
