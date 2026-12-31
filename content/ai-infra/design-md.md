---
title: DESIGN.md
description: A plain markdown file that tells a coding agent how a project's UI should look, so generated pages stay visually consistent.
tags: [ai-infra]
date: 2026-12-03
---

A **DESIGN.md** is a plain markdown file that describes how a project's UI should look: colours, fonts, spacing, components and the rules between them. A coding agent reads it before building UI, so every page it makes uses the same visual language instead of a fresh guess each time.

## AGENTS.md vs DESIGN.md

The two files split the job. A repository instruction file such as `AGENTS.md` says how to build the project ([[agent-skills|Agent Skills]]). `DESIGN.md` says how the project should look and feel.

- **AGENTS.md**: commands, conventions, what counts as done.
- **DESIGN.md**: tokens and visual rules for any screen the agent touches.

It is just markdown, with no design-tool export, JSON schema or special tooling. That keeps it readable by any agent that can read the working directory, and it lives in git next to the code it describes.

## What goes in it

A common layout has nine sections:

| # | Section | What it captures |
|---|---|---|
| 1 | Visual theme and atmosphere | Mood, density, design philosophy |
| 2 | Colour palette and roles | Semantic name, hex value, what each colour is for |
| 3 | Typography rules | Font families and the full size hierarchy |
| 4 | Component styles | Buttons, cards, inputs, navigation, with their states |
| 5 | Layout principles | Spacing scale, grid, use of whitespace |
| 6 | Depth and elevation | Shadow system, surface hierarchy |
| 7 | Do's and don'ts | Guardrails and anti-patterns |
| 8 | Responsive behaviour | Breakpoints, touch targets, how layouts collapse |
| 9 | Agent prompt guide | Quick colour reference and ready-to-use prompts |

The do's and don'ts carry a lot of weight. A short pair of rules, such as "the accent colour is used only for links and the main button" and "no colourful gradient backgrounds, no heavy shadows on the nav bar or plain buttons", stops the drift that a palette alone allows. A good file also boils the whole style down to one line, such as "off-white background, one blue accent, tight large headings, lots of whitespace", that you can paste straight into a prompt.

## Wiring it up

```mermaid
flowchart LR
  D[DESIGN.md in repo root] --> I[One line in the agent's instruction file]
  I --> A[Agent reads DESIGN.md before UI work]
  A --> U[UI uses the same tokens and rules]
```

The file enforces nothing on its own. The agent has to be told it exists. Put `DESIGN.md` in the repository root next to the README, then add one line to the instruction file the agent already reads, for example: "Before creating or changing UI, read DESIGN.md and use its tokens exactly."

> [!important]
> A DESIGN.md only helps if the agent loads it. Point to it from the instruction file, and keep the rules concrete: hex values, sizes and named components, not adjectives.

Ready-made DESIGN.md files written from well-known public websites exist as a starting point. Copy one into the project and ask the agent for a page in that style.

## Extracting a style from a reference

Writing the file by hand is not the only route. An agent skill can measure a reference instead: point it at a site, image or video and it writes a "taste" canvas, a small HTML page of the style rebuilt in real code. For a site it uses headless Chromium to read the rendered fonts, type styles, colours, borders, radii, spacing and transitions. For an image it reads sizes off a pixel grid.

The output has the same shape as a good DESIGN.md:

- **Values**: 4 to 12 CSS variables named by role (`--taste-ground`, `--taste-ink`, `--taste-accent`), never by the source.
- **Rules**: 3 to 6 one-line rules, each with a number, such as "headings 500 at 44/46, tracking -0.025em". Layout is written as shares ("text column about 45% of the width"), not coordinates, so a rule fits pages the source never had.
- **Pieces**: palette, fonts and type scale cards, the source's signature element, and one new element built only from the values and rules, as a check that they carry the style.

A rule earns its place only if a capable model told "make it look like this" would get it wrong without it.

Related: [[frontend/ai-ui-design-workflows|Designing Polished UIs with Agents]], [[frontend/index|Frontend]].

## Sources

- [Example DESIGN.md style cards](https://x.com/double_burger_2/status/2127968732035354991)
- [awesome-design-md README](https://github.com/VoltAgent/awesome-design-md)
- [DESIGN.md setup for coding agents](https://www.md-design.io/guide/ai-coding-agents)
- [Adding a DESIGN.md to your agent](https://onefold.me/help/using-design-md/add-design-md-to-your-agent)
- [extract-taste skill](https://x.com/Ibelick/status/2128766346716500384)
- [extract-taste SKILL.md](https://github.com/ibelick/skills/blob/main/skills/extract-taste/SKILL.md)
