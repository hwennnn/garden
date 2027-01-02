---
title: Garden MCP Search with FTS5 and In-Memory Embeddings
description: Follow one question through SQLite full-text search, in-memory embeddings and rank fusion to see which Garden passage an agent can cite.
tags: [search, ai-infra]
date: 2027-01-02
---

I can find [[backend/transactional-outbox|Transactional Outbox]] if I remember the name. What if all I remember is the bug?

> What if the database commits but the app dies before it sends the event?

I tried that question with the code behind `garden_search`, the lookup tool on Garden’s Model Context Protocol (MCP) server. **Full-text search** found the right note first. **Embeddings** put Payments first. Why did they disagree, and which note came back first?

The numbers below come from a local run with the pinned model on the [394-page Garden test snapshot](https://github.com/hwennnn/garden/blob/b3d85d1fed9aaa4e61c1f43ece0f1e809b4120b6/mcp/cases.json) before I added this guide. Even writing about this question can change the results.

## Which words get indexed?

Garden reads the plain text in Quartz's published `contentIndex.json`. It cuts each note into passages of up to 700 characters, preferring a line break, then a space. Each passage gets a row in SQLite's full-text search engine, **FTS5**. Only the first row also gets the title, slug (the page path) and tags.

Nobody picks a handful of keywords for the article. SQLite tokenizes all four fields. The first outbox passage includes “Commit, then publish. A crash in between loses the event.” Even the label `app` in the diagram makes it into the text.

An **inverted index** lets me start with a word and find the rows that contain it. Here's a tiny example with made-up row numbers.

- **Row 1** says “Commit, then publish the event.”
- **Row 2** says “Retry the event.”

Look up `commit` and I get row 1. Look up `event` and I get both rows. SQLite also records where each match occurred, so it can tell a title hit from a body hit.

## Which words survive the question?

The `garden_search` tool lowercases the words and drops a [short list of common words](https://github.com/hwennnn/garden/blob/b3d85d1fed9aaa4e61c1f43ece0f1e809b4120b6/mcp/garden.mts#L66-L78). SQLite indexes “the” in the article. The question loses “what”, “if”, “the”, “but” and “it”. Garden keeps the first 16 distinct terms, quotes each one and joins them with `OR`.

```text
"database" OR "commits" OR "app" OR "dies" OR "before" OR "sends" OR "event"
```

In the opening passage, `database`, `app` and `event` match directly. SQLite's `porter unicode61` tokenizer splits text into words and reduces English endings, so `commits` matches `Commit`. There’s no match for `dies`, `before` or `sends`. Stemming can’t connect “dies” to “crash”.

For three or more terms, Garden checks each matching row again. At least two distinct query terms must appear as literal substrings in the lowercased title, slug or passage. Tags don't count here. `commits` alone gets no credit for `Commit` on this second check. Our row still has three direct matches.

## Is an identifier an exact match?

Try a made-up field called `noteSlug`. Would `note_slug` or `note-slug` find it? Garden splits a lowercase-to-uppercase boundary before lowercasing, and punctuation separates words. All three queries become `"note" OR "slug"`. A page with just `note` qualifies. Yet SQLite keeps `noteSlug` together in the article, so the two search terms can miss the very spelling I typed.

Once a page ranks, Garden prefers a passage containing the whole query, ignoring case, for the snippet. Check the spelling in the passage before citing it. If every word gets dropped, as in “How does it?”, search returns `[]` before it even runs the model.

## Why did the outbox win on words?

[[keyword-search-and-bm25|BM25]] rewards words that occur in few rows. Repeating one word helps less each time, and a long row has more chances to match, so BM25 adjusts for length. SQLite sorts the best matches first by giving them **lower** scores.

Garden calls `bm25(search, 10, 5, 2, 1)`. It weights each hit by field. The title gets **10**, the slug **5**, tags **2** and the body **1**. For the shorter query `transactional outbox`, one `outbox` in the title and one in the slug already contribute 15 to the weighted count, before body hits. BM25 then applies the same diminishing returns to that count.

Our bug report never says “outbox”. The opening passage won on the words in its body.

## How does Garden build its in-memory embeddings?

For every passage, Garden puts the title on the first line and the passage underneath it. A local, quantized ONNX copy of [BGE small English v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5) runs on the CPU. Its own tokenizer turns the text into [[ml-systems/tokens-and-embeddings|token IDs]]. Garden caps the input at 256 tokens.

After the model processes the text, Garden takes the 384 numbers at the first token (`[CLS]`) and scales that vector to length one. That's the **embedding** it keeps in RAM. Training has taught the model to put questions near passages that answer them, even when they use different words.

Garden adds a search instruction to the original question, including the words FTS skipped, and embeds it once. To compare that vector with each passage, multiply corresponding numbers and add them up. Since both vectors have length one, this dot product gives their **cosine similarity**.

For a two-number example, take a question vector of `[1, 0]` and a passage vector of `[0.8, 0.6]`. Their similarity is `1 × 0.8 + 0 × 0.6 = 0.8`. Garden does the same arithmetic across all 384 numbers.

Garden keeps passages with a cosine of at least **0.61**. The best Payments passage scored **0.7224** and the best outbox passage **0.7202**. A cosine of 0.72 doesn’t mean a 72% chance of being right.

## Which note comes first?

Each search keeps its best passage per page, up to 30 pages. Garden combines the two **positions** using [[hybrid-search-and-reranking|reciprocal rank fusion]]. First place earns `1 / (3 + 1)`, second earns `1 / (3 + 2)`, and a missing page earns zero. Index pages and learning paths get half credit.

Garden returns five results by default. Here are the first three for the outbox question.

1. **Transactional Outbox** came first on words and second on meaning. `1/4 + 1/5 = 0.450`
2. **Payments** came sixth on words and first on meaning. `1/9 + 1/4 ≈ 0.361`
3. **Webhooks** came third on both. `1/6 + 1/6 ≈ 0.333`

Both searches put the outbox near the top. Payments lost more ground on words than it gained on meaning.

**Can combining them hurt?** In the same run, the [test question about double billing](https://github.com/hwennnn/garden/blob/b3d85d1fed9aaa4e61c1f43ece0f1e809b4120b6/mcp/cases.json#L18) put [[backend/idempotency|Idempotency]] fourth on words alone. It fell out of the first five after fusion. I’d retry with `Idempotency-Key`.

## What survives a restart?

The Markdown notes live in Git. Quartz publishes a snapshot of them. The MCP process holds the passage text, [SQLite database](https://www.sqlite.org/inmemorydb.html) and vectors in RAM. On restart it fetches the publication and embeds everything again.

For 2,542 passages, the vectors alone take `2,542 × 384 × 4` bytes, about **3.7 MiB** of 32-bit numbers. That leaves out the model, text and SQLite. A full scan takes just under a million multiplications per query. That’s small enough to check every passage. Double the collection and you double the work. Rebuilding from local JSON took about **40 seconds** on one Mac.

## When does a changed note show up?

Garden waits five minutes after each poll finishes. Identical publication bytes let it keep the whole index. On a change it builds a fresh index, reusing vectors whenever the title and passage text still hash to the same value. A tag edit can reuse every vector. A title edit changes the input for every passage in that note.

Garden swaps in the new index only when it's complete. A failed refresh leaves the last good copy available, so even a deleted note can still turn up. At one hour since the last success, requests get HTTP 503 until a refresh succeeds.

## Did the agent remember the answer?

If I open a new chat tomorrow, the agent can find the outbox again because the note is still published. Garden hasn't saved my question or learned that I use an outbox. Keeping a project decision across chats would be a separate [[ai-infra/session-vs-memory|agent memory]] write.

Only what the client brings into the model's **context** can help it answer this turn. Take the `slug` and `section` from `garden_search` and pass them to `garden_read`. If an edit changed the section ID, search again. [[ai-infra/retrieval-and-grounding|Read the evidence]] before citing the title and URL.

For this bug, the detail worth checking is **what commits together**. The business change and the event row go into one database transaction. A relay publishes later. It can publish twice, so the consumer still needs to handle duplicates.

## Sources

- [Garden's indexing and ranking code](https://github.com/hwennnn/garden/blob/b3d85d1fed9aaa4e61c1f43ece0f1e809b4120b6/mcp/garden.mts), [embedding code](https://github.com/hwennnn/garden/blob/b3d85d1fed9aaa4e61c1f43ece0f1e809b4120b6/mcp/embed.mts) and [refresh logic](https://github.com/hwennnn/garden/blob/b3d85d1fed9aaa4e61c1f43ece0f1e809b4120b6/mcp/publication.mts)
- [SQLite FTS5 tokenizers](https://www.sqlite.org/fts5.html#tokenizers) and [BM25 column weights](https://www.sqlite.org/fts5.html#the_bm25_function)
- [Garden's retrieval comparison and reproduction steps](https://github.com/hwennnn/garden/tree/b3d85d1fed9aaa4e61c1f43ece0f1e809b4120b6/mcp#reproduce-the-comparison)
