---
title: Context Receipts and Stable Prefixes
description: How to preserve provider prefix caches with a stable launch prompt, track delivered state with content-hash context receipts, and fence in-flight turns across compaction.
tags: [ai-infra, context-management, caching]
date: 2027-01-01
---

A long-lived agent reads mutable files—identity rules, durable memory, active task lists—that change between turns. If you rebuild the system prompt on every turn whenever a single line of memory changes, you break the provider's prefix cache and pay full uncached prefill on the entire history. **Stable launch prompts** and **context receipts** solve this by keeping the prefix immutable and injecting only the exact diff as a new message ([Glassbox: How a bot like Orca's is built](https://glassbox.hwendev.com/docs/how/long-lived-bot)).

## Stable launch prompts and provider prefix caching

Both [Anthropic Prompt Caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) and [OpenAI Prompt Caching](https://developers.openai.com/api/docs/guides/prompt-caching) match on an **exact token prefix** from the start of the request. Changing even one character near the top of the prompt invalidates the cached KV state for every token after it (see [[ml-systems/prefix-reuse-and-chunked-prefill|Prefix Reuse and Chunked Prefill]]).

To keep cache hit rates high in a long-lived session:

1. Put static instructions, tool schemas, and the initial snapshots of identity and memory files at the very front of the session (the **launch prompt**), and never edit them in place.
2. Append conversation turns, tool results, and later file updates strictly at the end as new messages.

One subtlety is worth keeping straight: **the context window is not an opaque cache you cannot control**, because your runtime constructs every prompt from scratch. What you do *not* control is what a model-written compaction summary chooses to keep, and which tokens in a long prompt the model's attention actually weights (see [[context-rot-and-attention-dilution|Context Rot and Attention Dilution]]).

## Context receipts: hash, diff, and re-inject

Rather than guessing whether the model has already seen the latest `MEMORY.md` or blindly re-sending the whole file every turn, track delivery in a **context receipts** table:

```sql
CREATE TABLE context_receipts (
  session_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  content_reference TEXT NOT NULL,
  context_generation INTEGER NOT NULL,
  delivered_at TIMESTAMP NOT NULL,
  PRIMARY KEY (session_id, file_name)
);
```

Before each model turn, the context builder hashes each watched file and compares it against the stored receipt:

```ts
const hash = sha256(currentText);
if (!receipt) {
  injectMessage(`Current ${fileName}:\n${currentText}`);
} else if (receipt.content_hash !== hash) {
  const delta = diffLines(loadRef(receipt.content_reference), currentText);
  injectMessage(`Your ${fileName} changed since your last turn.\n${delta}`);
}
// Persist receipt only after the model call succeeds
```

For example, if a user updates a preference, the injected delta might simply read: `Your memory changed since your last turn. Added: User prefers TypeScript.`

This avoids re-injecting unchanged files, prevents prefix-cache invalidation, and stops the runtime from assuming the model already knows about an out-of-band edit. Keep the limit in mind: **a receipt proves delivery into the prompt, not understanding or compliance by the model.**

## Clearing receipts on compaction and generation fencing

When [[context-compaction-and-retrieval|compaction]] replaces earlier turns with a summary, the summary may silently drop a fact that was delivered ten turns earlier. Every receipt from before compaction is now untrustworthy.

The fix is to **increment `context_generation` and clear all receipts** whenever compaction runs, so the next turn re-injects the full current files.

```mermaid
sequenceDiagram
    participant C as In-flight call (gen 5)
    participant S as Session state
    participant M as Compactor
    C->>S: Read gen = 5, start model turn
    M->>S: Compact history, bump gen = 6, clear receipts
    C->>S: Save receipt WHERE context_generation = 5
    S-->>C: 0 rows updated (fenced out)
```

Clearing receipts alone has a classic concurrency race: an in-flight model call that started during generation `5` can finish *after* compaction bumped the session to generation `6` and write a stale receipt, tricking turn 7 into skipping re-injection. Guard receipt writes with an atomic compare-and-set (`WHERE session_id = $1 AND context_generation = $call_gen`). This is the [[distributed-systems/leases-and-fencing|fencing token]] pattern applied to prompt context.

> [!important]
> Keep the launch prompt immutable so provider prefix caching stays hot, send state changes as append-only diffs tracked by content-hash receipts, and fence receipt writes with a monotonic `context_generation` across compactions.

## Sources

- [How a bot like Orca's is built (Glassbox)](https://glassbox.hwendev.com/docs/how/long-lived-bot)
- [Prompt Caching (Anthropic Docs)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [Prompt Caching (OpenAI Docs)](https://developers.openai.com/api/docs/guides/prompt-caching)
