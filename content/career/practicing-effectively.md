---
title: Practicing for Technical Interviews
description: "How to build lasting coding, system design, and behavioral skill using spaced repetition, pattern drills, and timed mocks."
tags: [career, interviews]
date: 2026-12-24
---

Effective technical practice means training the exact skills a hiring loop tests—recognizing patterns, explaining trade-offs aloud, and debugging under a clock—instead of passively reading solutions. Short, focused sessions beat marathon cramming.

Suppose you have 45 minutes on a weeknight. Reading five hard solutions without typing teaches almost nothing. Solving one medium problem under a 25-minute timer, checking where you stalled, and scheduling a clean re-solve four days later builds real recall.

## Pattern mastery over raw volume

Most coding questions reduce to roughly a dozen core patterns (the same patterns collected in curated lists like [Grind 75](https://github.com/yangshun/tech-interview-handbook) and classic recurring problems highlighted in [this topic summary](https://x.com/shubh19/status/2083847094033649708)): hash maps, two pointers, sliding window, binary search, trees, BFS/DFS graphs, heaps, tries, intervals, and basic dynamic programming.

Learn one pattern at a time using the wiki's [[dsa/index|DSA]] pages—start with [[dsa/hash-maps|Hash Maps]], [[dsa/two-pointers|Two Pointers]], [[dsa/sliding-window|Sliding Window]], [[dsa/binary-search|Binary Search]], [[dsa/breadth-first-search|Breadth-First Search]], and [[dsa/dynamic-programming|Dynamic Programming]].

## Use spaced repetition and an error log

**Spaced repetition** means revisiting a problem right before you would forget it—typically on day 1, day 4, day 10, and day 21. Keep a tiny error log with four columns: **Problem**, **Pattern**, **Where I got stuck**, and **Next review date**.

```mermaid
flowchart LR
  S[25 min timed attempt] --> C{Solved cleanly?}
  C -->|Yes| R1[Review in 10 days]
  C -->|No| L[Log exact stuck point]
  L --> R2[Re-solve from scratch in 3 days]
  R2 --> C
```

If you are stuck for more than 20 minutes with no progress, read just enough of the hint to unblock the core idea, close the hint, and write the code yourself. Never copy-paste a solution and mark it done.

## Practice system design and behavioral out loud

- **System design drills**: pick one system per week (for example, [[system-design/flash-sale|Flash Sale]], [[system-design/payments|Payments]], or [[system-design/code-search|Code Search]]). Set a 45-minute timer, draw the diagram on paper or a blank whiteboard, and narrate every trade-off aloud. Then compare your design against the reference page to spot missing failure modes.
- **Behavioral story bank**: write a one-page grid of 6 to 8 real projects you built. Map each project to common themes—a hard bug, a tight deadline, a disagreement, a mistake you owned, and a project you led—so you can adapt any story cleanly in STAR format.
- **Resume grilling**: walk through every bullet on your [[career/resumes|resume]] and ask "Why that database? What broke? What would you change today?" Open-source tools like [ASu-skills](https://github.com/Hisn00w/ASu-skills) (noted in [this post](https://x.com/pepetanyahu/status/2092846427059933596)) include an automated resume-grilling mode for this exact step.

## Run timed mock sessions

Coding alone in silence feels nothing like explaining your thought process to a stranger on a video call. Before your top-choice loops, run at least three timed mocks with a friend or peer:

1. Use a plain editor with no autocomplete if your target loop uses one.
2. Keep a strict 45-minute clock, including 5 minutes at the end for candid feedback.
3. Record one recurring habit to fix in the next mock (for example, jumping into code too early, forgetting space complexity, or going silent while debugging).

## A sustainable weekly schedule (6–8 hours/week)

| Day | Focus | Time |
|---|---|---|
| Mon / Wed / Fri | 1 timed coding problem + error-log review | 45–60 min each |
| Tue | Re-solve 2 older problems from your spaced-repetition queue | 45 min |
| Thu | 1 timed system design sketch or 2 STAR stories aloud | 60 min |
| Sat | 1 full mock session with a peer + debrief | 60–90 min |
| Sun | Rest (memory consolidates during sleep and off-days) | 0 min |

> [!important]
> Track failure modes, not total problems solved. Fixing three recurring habits—clarifying edge cases, testing by hand, and speaking your plan before coding—raises loop performance faster than solving another hundred problems.

## Sources

- [Tech Interview Handbook — Coding Study Plan and Grind 75](https://github.com/yangshun/tech-interview-handbook)
- [System Design Primer on GitHub](https://github.com/donnemartin/system-design-primer)
- [Recurring DSA and System Design archetypes (@shubh19)](https://x.com/shubh19/status/2083847094033649708)
- [Resume-grilling workflow (@pepetanyahu)](https://x.com/pepetanyahu/status/2092846427059933596)
