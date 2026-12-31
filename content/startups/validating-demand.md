---
title: Validating Demand
description: How to test whether strangers will actually pay for your solution using discovery calls, manual delivery and pre-sales before writing production code.
tags: [startups]
date: 2026-12-24
---

**Validating demand** means proving that strangers will give you money, time or reputation for a fix before you spend weeks building software. Suppose you think small accounting firms need an AI tool that cleans messy bank CSVs. Instead of coding for a month, you message 20 accountants, offer to clean their next 10 files by hand for $49, and see if three pay.

Compliments are **false positives** (signals that look good but predict nothing). If you ask a friend "would you use this?", they say yes to be polite. Only real commitments count.

## The validation ladder

Move up one rung at a time. Stop and adjust your problem if a rung fails:

```mermaid
flowchart LR
  C[1 - Discovery calls] --> L[2 - Smoke test page]
  L --> M[3 - Concierge manual delivery]
  M --> P[4 - Pre-sale deposit]
  P --> B[5 - Build MVP]
```

1. **Discovery calls.** Talk to 10–15 target buyers about their past week, not your idea.
2. **Smoke test.** A one-page site describing the fix and its price, with a "Start now" button that collects an email or books a call. Measure what percent of visitors click.
3. **Concierge MVP (Minimum Viable Product).** Deliver the result manually behind the scenes using scripts and AI prompts while the customer sees the finished output. This is [doing things that don't scale](https://paulgraham.com/ds.html) so you learn every edge case first.
4. **Pre-sale.** Ask for a refundable deposit or first month's payment (for example, $49 or $200) before building the automated product. Three to five paying strangers beat 500 waitlist emails.

## Five-question discovery script

Ask about real past behavior, never hypothetical futures:

1. "Walk me through the last time you had to deal with [problem]."
2. "What was the most annoying or expensive part of that?"
3. "What are you using today to handle it, and how much does that cost in hours or dollars?"
4. "Have you tried fixing this before? What stopped you?"
5. "If I could deliver [exact outcome] by Friday for [$X], would you want to try it?"

## Seven-day validation checklist

- **Day 1–2:** Pick one target buyer and list 30 specific people or companies you can reach via email, X or LinkedIn.
- **Day 3–4:** Send 30 short, plain messages asking for a 10-minute call about their current workflow. Do not pitch a product in message one.
- **Day 5:** Run 5–8 discovery calls and write down the exact words buyers use to describe the pain.
- **Day 6:** Put up a plain one-page offer using their exact words and a real price tag.
- **Day 7:** Ask the three warmest leads to pay for a manual pilot or pre-sale. If zero say yes, ask why and change the offer, price or audience before writing code ([source](https://x.com/tutuMochi/status/2135438886201618768)).

> [!important]
> A waitlist proves curiosity; a credit card charge proves demand. Never build a full app until at least three strangers have paid or committed real work to get the outcome.

Related: [[startups/finding-a-problem|Finding a Problem]], [[startups/pricing-and-packaging|Pricing and Packaging]], [[startups/building-fast-with-ai|Building Fast with AI]].

## Sources

- [Do Things that Don't Scale (Paul Graham)](https://paulgraham.com/ds.html)
- [How to Get Startup Ideas (Paul Graham)](https://paulgraham.com/startupideas.html)
- [Picking one stream and running a focused 7-day plan](https://x.com/tutuMochi/status/2135438886201618768)
