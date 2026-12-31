---
title: Prompting Techniques
tags: [ai-infra]
date: 2026-10-26
description: "Prompt patterns: asking for a graded list of project ideas, building a web page in small steps, rewriting a task prompt to be deeper or to use expert terms before you run it, and asking for measured proof."
---

A prompt works better when it tells the model the shape of the answer you want, not just the topic.

## Asking for project ideas

Give the model your skill list and ask for ideas that are different from each other and actually buildable. Ask it to sort them from simple to complex. For each idea, ask for:

- how to build it with those skills, with pseudocode
- how to package and deploy it
- a rough time estimate

The extra fields stop the model from giving you a list of vague titles.

## Building a web page

Ask for a whole page in one go and you usually get a generic template. Three habits help:

1. **Set the design rules first.** Give the grid, spacing and motion rules up front instead of leaving it open.
2. **Build it in parts.** Ask for the hero, then the interactions, then the data cards, rather than thousands of lines at once. A bug then stays inside one part.
3. **Tune effects last.** Ask for transitions and animations as a separate step once the layout works.

## Rewriting the prompt before you run it

A first-pass task prompt often asks for the wrong thing in plain words. Two small reusable prompts, saved as slash commands, have the model rewrite your prompt first. You review the rewrite, then run it.

```mermaid
flowchart LR
  A[Rough task prompt] --> B{Rewrite}
  B -->|sharpen| C[Deeper task: pro methods, raw inputs, outside check]
  B -->|reframe| D[Same task in expert terms]
  C --> E[You review]
  D --> E
  E --> F[Run the agent]
```

### Sharpen: deeper, not bigger

Before rewriting, the model answers four questions:

1. What would a top professional in this field do here that you didn't ask for?
2. What is the rawest material they would start from, instead of an already digested summary?
3. Which specific methods and tools would they use?
4. What, other than you or the model, would show the result is right?

The rewritten prompt asks for exactly that. It also tells the agent to prototype any choice an experiment can settle and recommend an option from what it saw. Product or taste choices that no experiment can settle stay with you.

### Reframe: learn the expert words

This one teaches the terms experts use for what you are building, then rewrites your description with them. If your description could mean more than one problem, it first lists two or three candidates, each with its naming term and the sign that tells it apart.

- 8 to 12 terms, ranked by how much each would change what gets built. Each has a one-sentence meaning, the part of your description it names, a real project or paper that uses it, and what it lets you ask an agent for.
- Two or three neighboring fields that solved the same shape of problem under other names, with what carries over and where the analogy breaks.
- What you didn't mention but should care about.

Every link must be opened and checked. Any citation that can't be confirmed gets cut.

## Asking for numbers

An agent can easily say a change is better and show no numbers. Adding "prove it empirically" to an ask fixes that: "make this faster" becomes "make this faster and prove it empirically", so the agent has to show the times.

The loop it should follow:

```mermaid
flowchart LR
  C[Write the claim and how to score it] --> B[Run a baseline]
  B --> X[Change one thing]
  X --> R[Rerun the same way 3 times]
  R --> K{Clear win?}
  K -->|yes| Keep[keep]
  K -->|no| Drop[drop]
```

If the result can't be measured, stop instead of guessing. The agent runs the measurements and shows the commands. You decide what "better" means and whether to keep the change.

The same ask fits more than speed:

- **Speed**: the same command before and after.
- **Skills and docs**: run the task with the skill or doc, then without it, to see if it earns its place in the context window.
- **Model choice**: the same task on two models, scored on one sheet.

> [!important]
> Read the rewrite before you run it. It should ask for deeper work or sharper terms, not simply more work. And ask for numbers, not claims.

For how agents and grounding fit together, see [[AI Infra]].

## Sources

- [Generating polished web pages](https://x.com/AYi_AInotes/status/2093988094198321226)
- [Using the reframe and sharpen commands](https://x.com/victor_wu/status/2125232993010897050)
- [sharpen prompt](https://github.com/cursor/plugins/blob/main/pstack/skills/sharpen/SKILL.md)
- [reframe prompt](https://github.com/cursor/plugins/blob/main/pstack/skills/reframe/SKILL.md)
- [Ten prompt habits for coding agents, including "be empirical"](https://x.com/Av1dlive/status/2128882018692026426)
