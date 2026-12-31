---
title: Career and Interviews Roadmap
description: "A 6-stage checklist for running a software engineering job search, clearing technical loops, negotiating offers, and growing in the role."
tags: [roadmap, career, interviews]
date: 2026-12-24
---

A software engineering job search works best as a staged system rather than a burst of random applications. Work through these six stages in order; each stage pairs the wiki pages to read with a concrete exercise and a clear check for when you are ready to move on.

```mermaid
flowchart LR
  S1[1: Target roles] --> S2[2: Resume and proof]
  S2 --> S3[3: Outreach]
  S3 --> S4[4: Technical practice]
  S4 --> S5[5: Offers]
  S5 --> S6[6: Career growth]
```

## Stage 1: Define targets and build a sourcing funnel

Learn how engineering sourcing channels compare and how company stage affects your learning speed and risk.

- [ ] [[career/index|Career, Jobs, and Interviews]]: overview of the full hiring and growth pipeline
- [ ] [[career/finding-roles|Finding Engineering Roles]]: comparing job boards, curated lists, freshly funded startups, and team-stage trade-offs
- [ ] [[engineering-practice/team-structure|Team Structure]]: how engineering teams organize ownership and collaboration

**Hands-on exercise**: Create a 6-column tracking spreadsheet (Company, Stage/Size, Role, Channel, Contact, Next action) and populate it with 20 real target companies—a mix of early-stage and established teams that match your technical interests.

**You're done when**: Every row has a real role or team fit, a chosen entry channel, and a named contact or referral path.

## Stage 2: Build a high-signal resume and public proof of work

Learn how hiring managers scan a resume in six seconds, how to write measurable XYZ bullets, and how public code backs up your claims.

- [ ] [[career/resumes|Engineering Resumes and Proof of Work]]: ATS formatting, XYZ bullet formula, GitHub curation, and self-audit checklist
- [ ] [[engineering-practice/code-review|Code Review]]: what clean, reviewable pull requests look like in practice

**Hands-on exercise**: Rewrite your resume to fit cleanly on one single-column page using XYZ bullets for your top three roles or projects. Polish one public repository with a clear README, runnable setup, and tests, then run the 6-second self-audit checklist on your PDF.

**You're done when**: Copy-pasting your PDF into plain text preserves clean reading order, every top bullet pairs a concrete outcome with a technical mechanism, and you can defend every line in a 10-minute technical discussion.

## Stage 3: Launch referrals and direct outreach

Learn when to ask for a warm referral versus sending a short cold email to founders or hiring managers, and how to follow up without spamming.

- [ ] [[career/referrals-and-outreach|Referrals and Cold Outreach]]: warm referral requests, the 2–9 month post-seed startup playbook, email templates, and follow-up cadence

**Hands-on exercise**: Pick 10 companies from your Stage 1 tracker. Send 5 warm referral requests (with role link, 2 fit bullets, and paste-ready blurb) and 10 tailored 100-word cold emails (2 decision-makers each at 5 small teams), then schedule day-4 and day-9 follow-ups.

**You're done when**: You have logged your first 15 outreach messages in your tracker with follow-up dates set and measured your initial reply rate.

## Stage 4: Master the interview loop and build a practice system

Learn how structured loops grade coding, system design, behavioral, take-home, and AI architecture rounds, and set up a repeatable spaced-repetition routine.

- [ ] [[career/the-interview-loop|The Software Engineering Interview Loop]]: structured rubrics, coding rhythm, system design flow, STAR stories, and take-homes
- [ ] [[career/practicing-effectively|Practicing for Technical Interviews]]: pattern drills, spaced repetition, error logs, and timed mock sessions
- [ ] [[dsa/index|DSA]]: core data structures and algorithm patterns for coding rounds
- [ ] [[system-design/index|System Design]]: worked architecture examples (payments, async jobs, caching, flash sales)
- [ ] [[ml-systems/index|ML Systems]]: model serving and retrieval concepts for AI engineering loops

**Hands-on exercise**: Start a 4-column error log and complete two weeks of the spaced-repetition schedule (6 timed coding problems across 3 core patterns, 2 timed 45-minute system design sketches, a 6-story STAR grid, and 2 timed peer mock sessions).

**You're done when**: You can clarify constraints, state complexity, code, and hand-trace a medium problem inside 35 minutes, sketch a high-level system with two bottlenecks in 45 minutes, and tell 6 concrete STAR stories without rambling.

## Stage 5: Evaluate offers and negotiate calmly

Learn how base salary, bonuses, RSUs, stock options, strike prices, cliffs, and dilution combine into real compensation, and how to counter with data.

- [ ] [[career/offers-and-negotiation|Offers, Equity, and Negotiation]]: total compensation math, private equity traps, market benchmarking, and counter-offer scripts

**Hands-on exercise**: Build a 4-year compensation comparison sheet for two sample packages (one public-company RSU offer and one startup option offer) under three exit scenarios (0x, 1x, 3x), and write a calm counter-offer email anchored to market data.

Use these example inputs for the startup offer. They are made-up numbers for practice, not a real offer:

- Option count: 10,000
- Strike price: \$1.00 per share
- Vesting: 4 years with a 1-year cliff
- Common-share proceeds per share: \$0 in the 0x scenario, \$2.00 in the 1x scenario, and \$6.00 in the 3x scenario

Payout before taxes is `vested options × max(0, common-share proceeds per share - strike price)`. After the cliff, 2,500 options are vested, so the 1x scenario pays 2,500 × \$1.00 = \$2,500. If you stay all 4 years, all 10,000 options vest, so the 3x scenario pays 10,000 × \$5.00 = \$50,000, and the 0x scenario pays \$0.

**You're done when**: You can compute annualized liquid cash versus illiquid equity from any offer letter, list the five equity questions to ask a startup, and state your target band calmly in writing.

## Stage 6: Onboard fast and grow from junior to staff

Learn how engineering levels expand in ownership, how IC and management tracks compare, and how to document your impact continuously.

- [ ] [[career/career-growth|Engineering Career Growth]]: leveling expectations, IC vs EM, staff archetypes, forward-deployed ownership, and brag documents
- [ ] [[engineering-practice/onboarding-experienced-engineers|Onboarding Experienced Engineers]]: ramping into a new codebase and team cleanly
- [ ] [[engineering-practice/verification|Verification]]: shipping reliable changes with automated checks

**Hands-on exercise**: Start a living brag document with four sections (Projects shipped, Design/reviews, Glue/mentoring, Lessons learned) and set a recurring 15-minute calendar block every other Friday to update it.

**You're done when**: Your brag document has at least three concrete entries with measurable outcomes and you have mapped one skill gap to close over the next quarter.
