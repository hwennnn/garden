---
title: Browser Agents
description: How browser agents perceive web pages using DOM pruning, accessibility trees, and visual grounding, and how they verify actions reliably.
tags: [ai-infra, agents, browser]
date: 2027-01-01
---

A **browser agent** completes tasks on real websites by observing a live browser page, picking an action (click, type, scroll, navigate), and checking whether the page moved closer to the goal. Unlike API-calling agents, browser agents operate on messy, stateful UIs built for humans—where a single page can hold 50,000 tokens of raw HTML and silent JavaScript handlers.

```mermaid
flowchart LR
    A[Live browser tab] --> B[Observation: AXTree + Screenshot]
    B --> C[Model chooses action + target ID]
    C --> D[Execute via CDP or Playwright]
    D --> E[Action verification: DOM diff, URL, visual state]
    E -->|goal not met| B
    E -->|verified done| F[Return result]
```

## Why raw DOM fails

Passing `document.documentElement.outerHTML` directly to a model breaks fast:

- **Token explosion.** A modern web app easily exceeds 100 KB of nested `<div>` wrappers, inline SVGs, CSS classes, and tracking attributes—most of which carry zero semantic meaning.
- **Hidden and off-screen noise.** Collapsed modals, `display: none` nodes, and occluded elements look identical to visible buttons in raw HTML.
- **Shadow DOM and iframes.** Payment forms, rich editors, and embedded widgets often live inside Shadow DOM roots or cross-origin `<iframe>` boundaries that plain DOM selectors miss.

## Accessibility trees (AXTree)

Browsers already compute a clean semantic view of every page for screen readers: the **Accessibility Tree (AXTree)**, accessible via Chrome DevTools Protocol (`Accessibility.getFullAXTree`) or Playwright's ARIA snapshot API ([Playwright Aria Snapshots](https://playwright.dev/docs/aria-snapshots)).

An AXTree strips layout wrappers and exposes only interactive or meaningful nodes with their **role**, **name**, and **state**:

```text
[12] textbox "Search flights" value="SFO"
[13] checkbox "Direct flights only" checked=false
[14] button "Search" enabled=true
```

Each interactive node receives a short numeric reference (`[14]`) mapped back to its backend DOM node ID. Compared to raw HTML, an AXTree typically cuts observation size by 10×–50× while preserving the exact elements a user can click or type into—a core design used in [WebArena](https://arxiv.org/abs/2307.13854).

## Visual grounding and Set-of-Mark

AXTrees fail whenever a site uses unlabeled icon buttons (`<div onclick=...>` with no ARIA role), HTML5 `<canvas>` elements, maps, or overlapping cookie banners that block clicks even though the underlying button looks "enabled" in the tree.

**Visual grounding** feeds a viewport screenshot to a vision-language model so it sees what a human sees. Two grounding methods dominate:

| Method | How targeting works | Strengths | Failure modes |
|---|---|---|---|
| **AXTree / pruned DOM** | Model outputs element ID `[14]` | Fast, cheap, exact text & form state | Misses canvas, custom divs, visual occlusion |
| **Set-of-Mark (SoM)** | Overlay numbered bounding boxes on interactive elements in the screenshot ([Set-of-Mark](https://arxiv.org/abs/2310.11441)) | Combines visual layout with discrete IDs; avoids coordinate math | Cluttered pages produce overlapping tags; misses unlabeled non-DOM targets |
| **Coordinate grounding** | Model predicts `(x, y)` pixel coordinates directly | Works on any pixel (canvas, PDFs, nested iframes) | Sensitive to viewport scaling, DPR, and small click targets |
| **Hybrid (AXTree + SoM/screenshot)** | Pair compact AXTree with a marked screenshot | Best accuracy across complex apps ([SeeAct](https://arxiv.org/abs/2401.01614)) | Higher token cost and screenshot latency per step |

In **SeeAct**, pairing visual perception with structured DOM/element grounding outperformed either modality alone on real-world websites from [Mind2Web](https://arxiv.org/abs/2306.06070).

## Action verification

Clicking a button in Playwright can return "success" even when nothing happened—because a sticky header intercepted the click, a React hydration pass hadn't finished, or client-side validation silently rejected the form.

Reliable browser agents verify every state-changing action before moving on:

1. **Wait for stability, not fixed sleeps.** Wait for specific post-conditions (network idle for XHR calls, URL change, target selector state change, or MutationObserver settling) instead of brittle `sleep(2000)`.
2. **Compute an observation diff.** Compare pre-action and post-action AXTree/URL state. If three clicks produce zero DOM mutation and no navigation, surface that explicitly to the model (`"Click on [14] caused no page change; an overlay may be blocking it"`) so it does not loop. Record the pre-action observation, the action, and this diff together in the [[agent-trace-ingestion-sampling-and-debugging|run trace]].
3. **Guard irreversible actions.** Intercept checkout, delete, or submit actions with an explicit policy or human-approval gate before dispatching the final click (see [[agent-guardrails|Agent Guardrails]]).

> [!important]
> Perception is only half the battle in browser agents. Pairing an accessibility tree with visual grounding solves element targeting, while post-action state diffs stop agents from silently looping on dead clicks.

Related: [[system-design/headless-browser-fleets|Headless Browser Fleets]], [[web-crawling-and-search/js-rendering-with-playwright-and-cdp|JS Rendering with Playwright and CDP]].

## Sources

- [WebArena: A Realistic Web Environment for Building Autonomous Agents](https://arxiv.org/abs/2307.13854)
- [Mind2Web: Towards a Generalist Agent for the Web](https://arxiv.org/abs/2306.06070)
- [SeeAct: GPT-4V(ision) is a Generalist Web Agent, if Grounded](https://arxiv.org/abs/2401.01614)
- [Set-of-Mark Prompting Unleashes Extraordinary Visual Grounding](https://arxiv.org/abs/2310.11441)
- [Playwright Aria Snapshots](https://playwright.dev/docs/aria-snapshots)
