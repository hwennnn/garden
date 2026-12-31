---
title: DOM Reflow and Pure-JS Text Layout
description: A beginner-friendly explanation of why browser DOM reflow makes variable-height lists janky, and how pure TypeScript text measurement libraries like pretext compute line breaks and heights without touching the DOM.
tags: [frontend]
date: 2026-12-24
---

**DOM reflow** (also called **layout**) is the step where a web browser recalculates the exact size and position of elements on a page. Measuring text height by inserting elements into the **DOM** (Document Object Model, the browser's live tree of HTML elements) forces a reflow, which is one of the biggest causes of janky scrolling in web apps.

**Small concrete example:** Imagine a chat app with 50,000 messages of different lengths. To implement **virtual scrolling** (rendering only the ~20 messages currently visible on screen so the page stays fast), you need to know how tall every message is before scrolling to it. If you guess the height, the scrollbar jumps as you scroll up; if you render every message into the DOM to measure it, the browser stalls.

## The classic chicken-and-egg trap

```mermaid
flowchart LR
  subgraph Classic[Classic DOM Measurement]
    T1[Text + 300px box] --> Insert[Insert into DOM]
    Insert --> Reflow[Browser Reflow: slow]
    Reflow --> Read[Read offsetHeight]
  end
  subgraph Pure[Pure-JS Text Layout]
    T2[Text + Font + 300px width] --> Calc[Pure TS Line-Break Math]
    Calc --> Out[Exact lines & height: no DOM]
  end
```

For more than twenty years, frontend code faced a loop: you wanted to know a text block's height *before* rendering it, yet the only way to ask the browser how a paragraph wrapped inside a 300 px box was to insert it into the DOM, trigger a reflow, and read `offsetHeight`.

Doing that repeatedly inside a loop causes **layout thrashing** — forcing the browser to stop painting frames while it recalculates geometry over and over. That is why variable-height virtualized feeds, masonry grids, and auto-resizing chat windows have historically been hard to keep smooth.

## Pure-function text measurement (`pretext`)

Pure TypeScript text layout libraries such as Cheng Lou's **`pretext`** bypass the DOM entirely by implementing the browser's text-shaping and line-breaking rules in JavaScript ([pretext overview](https://x.com/tvytlx/status/2038204934676767166)).

Text layout becomes a **pure function**: give it a string, a font specification, and a container width, and it returns the exact line breaks and pixel height without creating a single DOM node or triggering a reflow.

That unlocks patterns that were previously painful or slow:

- **120 fps virtual scrolling**: pre-compute exact heights for 100,000 variable-height text cards without scroll jumps.
- **Tight chat bubbles**: shrink a multi-line message bubble to the exact width of its longest wrapped line instead of leaving awkward trailing whitespace.
- **Dynamic multi-column and accordion layouts**: reflow magazine-style columns or expanding panels smoothly on resize.
- **Predictable layout for AI-generated UIs**: when an agent generates UI code, calling a deterministic pure function for text geometry is simpler and less error-prone than wrestling with fragile CSS hacks ([pretext overview](https://x.com/tvytlx/status/2038204934676767166)).

## DOM layout vs pure-JS text measurement

| Approach | Touches DOM / triggers reflow? | Best fit | Trade-off |
|---|---|---|---|
| Standard browser CSS layout | Yes (handled by browser engine) | Normal articles, forms, static pages | Zero extra JS; slow only when JS measures heights repeatedly |
| Pure-JS text layout (`pretext`) | No | Huge variable-height virtual lists, chat feeds, canvas/custom layouts | Adds a JS measurement step; must match loaded web fonts accurately |

> [!important]
> You do not need to replace CSS for ordinary pages. Reach for pure-JS text measurement when your app must know exact text heights *before* rendering — especially in large variable-height virtual lists and chat timelines.

Related: [[ai-ui-design-workflows|Designing Polished UIs with Agents]], [[react-local-state|React Local State]], [[index|Frontend]].

## Sources

- [Cheng Lou's pretext: pure TypeScript text measurement without DOM reflow](https://x.com/tvytlx/status/2038204934676767166)
