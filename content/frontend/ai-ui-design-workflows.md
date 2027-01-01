---
title: Designing Polished UIs with Agents
description: A beginner-friendly guide to getting clean, finished interfaces from coding agents using DESIGN.md tokens, real icon and typography primitives, modular section prompts, and state discipline.
tags: [frontend, ai-infra]
date: 2026-12-24
---

**AI UI design workflows** replace vague styling prompts ("make it look modern") with concrete design tokens, real visual primitives, and modular section-by-section builds so agent-generated interfaces look finished instead of generic.

This matters because an unconstrained model falls back to the same default clichés — purple gradients, emoji inside buttons, cramped cards, and thousand-line single-file pages that break as soon as you tweak one section.

**Small concrete example:** Compare two prompts for a pricing page. Prompt A says "build a sleek SaaS pricing page" and produces a generic dark-blue gradient with inconsistent padding. Prompt B points the agent to a `DESIGN.md` with exact hex colors and a 4 px spacing scale, specifies [Lucide](https://lucide.dev) icons instead of emoji, and asks it to build only the pricing grid section first and verify a screenshot. Prompt B takes five minutes longer up front and saves an hour of cleanup.

## Give the agent references, then a separate review

Suppose you tell an agent that a search page with no results "feels off". It has to guess whether you mean the colors, the spacing, or the wording. A narrower request is to find how existing apps show an empty state after a search, and to explain which choice to borrow.

[ThinkUI](https://github.com/Dionisselami/thinkui) exposes such references through MCP (Model Context Protocol), a standard way for an agent to call external tools. The agent asks about a specific design decision and gets back screens, the flow they belong to, and their licenses. Most of those screens are for study only, so the agent should borrow the idea rather than copy the screen. [Animatix](https://github.com/Dionisselami/animatix-skill) does something similar for motion: it returns ready-made animations and tells the agent to check them against the project's design tokens and for users who prefer reduced motion.

A separate review skill then checks the result against concrete rules. [Impeccable](https://github.com/pbakaus/impeccable) runs a design critique independently of an automated detector and a browser inspection, so the detector's findings do not steer the design review. [Taste Skill](https://github.com/Leonxlnx/taste-skill) has the agent render the page and inspect it at both quarter size and full size. For motion, [Emil Kowalski's skills](https://github.com/emilkowalski/skills) replace "make it smoother" with measurable rules, such as keeping most interface animations under 300 milliseconds and animating `transform` and `opacity` instead of layout properties.

These rules are opinions from their authors and do not always agree. Let the project's own brief win when they conflict, and load only the skills needed for the current task.

## The four-step UI workflow

```mermaid
flowchart LR
  Tokens[Step 1: Define DESIGN.md & Axioms] --> Prim[Step 2: Pick Real Icons, Fonts & Palette]
  Prim --> Mod[Step 3: Build Section by Section]
  Mod --> Check[Step 4: Visual Screenshot & State Check]
  Check -->|tweak| Mod
```

### 1. Start with concrete design axioms and `DESIGN.md`

A **design token** is a named constant for a visual value — such as a background color, border radius, or font size — shared across every component. Putting your tokens and explicit "do not" rules into a repository `DESIGN.md` gives the agent hard numbers instead of adjectives (see [[ai-infra/design-md|DESIGN.md]]).

You can also pair `DESIGN.md` with a dedicated **taste skill** (such as [impeccable.style](http://impeccable.style)) or explicit layout axioms — for example, a bento grid layout, restrained whitespace, subtle micro-interactions, and a strict limit on accent colors — so the model starts from a coherent visual language rather than generic templates ([taste skill and screenshot recreation](https://x.com/MengTo/status/2074338011882623342), [design axioms and modular web pages](https://x.com/AYi_AInotes/status/2093988094198321226)).

### 2. Use real visual primitives, not placeholders

Small visual details separate a prototype from a finished app ([tools to make an app look finished](https://x.com/thenowhereway/status/2117126193912701380)):

- **Icons**: use a consistent SVG icon library like [Lucide](https://lucide.dev) instead of mixing emoji into buttons and menus.
- **Color palettes**: test contrast and accent hierarchy on a real sample layout (for example with [Realtime Colors](https://realtimecolors.com)) before writing CSS variables.
- **Typography**: choose one heading font and one readable body font that pair well (for example using [Fontjoy](https://fontjoy.com)) and lock down your type scale.
- **3D and motion components**: when a hero section needs WebGL or motion, start from an open-source component library (such as [ThreeUI](https://x.com/MengTo/status/2090817187900780961) for Three.js components) and have the agent adapt its theme and layout rather than generating complex 3D math from scratch.

### 3. Build and redesign section by section

Asking an agent to output an entire multi-section page in one turn causes layout drift and makes debugging slow. Split the page into independent modules — hero, feature grid, interactive data cards, pricing, footer — and generate, inspect, and refine one section at a time ([modular page generation](https://x.com/AYi_AInotes/status/2093988094198321226)). Even automated live-redesign tools work best by targeting one viewport section at a time (for instance, firing an `IntersectionObserver` when a section enters the screen) rather than rewriting the whole DOM at once ([section-by-section live redesign](https://x.com/0xMovez/status/2103177715125752176)).

### 4. Keep component state and layout predictable

Fast UI generation often creates hidden frontend bugs:

- **Avoid piles of `useState`**: agents love adding separate `useState` hooks for every toggle and field, which easily go out of sync. Group related local state into a `useReducer` with explicit actions and back it with a lint rule (see [[react-local-state|React Local State]] and [React state advice for AI code](https://x.com/vikingmute/status/2115797935401369801)).
- **Verify visually**: capture desktop and mobile screenshots (or a short screen recording of interactive states) before merging so clipped text, broken spacing, and contrast bugs never ship silently.

| Failure mode | Why agents do it | Fix |
|---|---|---|
| Generic purple-gradient template | Vague style prompt | Add `DESIGN.md` with exact hex colors, spacing, and "don't" rules |
| Emoji buttons and clashing fonts | No asset choices specified | Specify Lucide icons, tested palette, and locked font pair |
| Tangled 1,000-line page file | Whole-page single-shot prompt | Generate and verify one section module at a time |
| Out-of-sync UI state bugs | Piles of independent `useState` hooks | Enforce `useReducer` + lint rules for complex local state |

> [!important]
> Never ask an agent to "make it look good." Give it exact tokens in `DESIGN.md`, pick real icons and fonts up front, and build one section at a time.

Related: [[ai-infra/design-md|DESIGN.md]], [[react-local-state|React Local State]], [[dom-reflow-and-text-layout|DOM Reflow and Pure-JS Text Layout]].

## Sources

- [Tools to make an app look finished](https://x.com/thenowhereway/status/2117126193912701380)
- [Taste skill and impeccable.style for non-generic UI design](https://x.com/MengTo/status/2074338011882623342)
- [Design axioms and modular web page generation](https://x.com/AYi_AInotes/status/2093988094198321226)
- [ThreeUI open-source Three.js components for agents](https://x.com/MengTo/status/2090817187900780961)
- [Section-by-section live site redesign with IntersectionObserver](https://x.com/0xMovez/status/2103177715125752176)
- [Preventing uncoordinated useState in AI-generated React code](https://x.com/vikingmute/status/2115797935401369801)
- [ThinkUI](https://github.com/Dionisselami/thinkui)
- [Animatix skill](https://github.com/Dionisselami/animatix-skill)
- [Taste Skill](https://github.com/Leonxlnx/taste-skill)
- [Impeccable](https://github.com/pbakaus/impeccable)
- [Emil Kowalski's design engineering skills](https://github.com/emilkowalski/skills)
