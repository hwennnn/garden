---
title: Startups and Indie Hacking Roadmap
description: A six-stage beginner-to-profitable roadmap covering problem discovery, validation, pricing, building fast with AI, distribution, services-to-product, and unit economics.
tags: [roadmap, startups]
date: 2026-12-24
---

This roadmap walks you from zero business background to running a small, profitable AI product or productized service. Follow the stages in order: validate a real problem before writing code, set value-based pricing before launching, and track unit economics from your very first paying customer.

```mermaid
flowchart LR
  S1[1 - Problem] --> S2[2 - Validation]
  S2 --> S3[3 - Pricing & Money]
  S3 --> S4[4 - Fast AI MVP]
  S4 --> S5[5 - Distribution]
  S5 --> S6[6 - Services to Product]
```

## Prerequisites

No prior business, finance or startup background is required. Every term is defined on first use. If you also want to automate your product's engineering pipeline, see [[paths/ci-verification-and-software-factories|CI, Verification and Software Factories Roadmap]].

## Stage 1: Find a painful problem and a narrow subniche

**What to learn:** The difference between painkillers and vitamins, why narrow subniches beat broad categories, and why picking one revenue stream beats chasing eight.

- [ ] [[startups/finding-a-problem|Finding a Problem]]: painkillers vs vitamins, subniches, and the problem scorecard

**Hands-on project:** Spend three days auditing your own manual tasks and reading complaints in two online communities. Write down five candidate problems, score all five with the Problem Scorecard, and pick the single highest-scoring problem (minimum 15/20).

**You're done when:** You can state in one plain sentence who has the problem, how often it hurts, and what they already spend in time or money trying to fix it.

## Stage 2: Validate demand before writing code

**What to learn:** Why compliments are false positives, how to run five-question discovery calls, and how to prove willingness to pay with manual delivery and pre-sales.

- [ ] [[startups/validating-demand|Validating Demand]]: discovery calls, smoke tests, concierge delivery and pre-sale deposits

**Hands-on project:** Message 30 target buyers, complete at least 6 discovery calls, publish a one-page smoke test using their exact words, and deliver the outcome manually to your first 3 customers.

**You're done when:** At least three strangers have paid you money (a pilot fee or pre-sale deposit) for the outcome before you build the automated app.

## Stage 3: Set pricing and understand unit economics

**What to learn:** Value-based pricing vs cost-plus, three-tier packaging, annual plans, and how gross margin, CAC, churn, LTV and payback period determine whether growth makes money.

- [ ] [[startups/pricing-and-packaging|Pricing and Packaging]]: value-based pricing, three-tier templates and protecting AI margins
- [ ] [[startups/unit-economics|Unit Economics]]: ARPU, COGS, gross margin, CAC, churn, LTV, payback and personal runway
- [ ] [[ai-infra/usage-metering|Usage Metering]]: tracking credits and token spend per customer

**Hands-on project:** Build a one-page pricing table (Starter / Pro / Team plus an annual option) and a spreadsheet modeling your worst-case AI token COGS, gross margin, LTV, CAC and payback period at 5% monthly churn. Write your one-page personal Operating Manual with your monthly burn and runway target.

**You're done when:** Your model shows at least 70% gross margin even if a customer uses 100% of their tier quota, and an LTV:CAC ratio of at least 3:1.

## Stage 4: Build a vertical slice fast with AI

**What to learn:** How to ship one working vertical slice on a boring stack in a weekend, separate AI drafting from human-approved writes, and verify live flows before users touch them.

- [ ] [[startups/building-fast-with-ai|Building Fast with AI]]: weekend MVP playbook, HITL approval gates and low-cost incorporation
- [ ] [[engineering-practice/verification-skill|Verification Skill]]: proving your signup, core workflow and checkout work on the live app
- [ ] [[ai-infra/agent-budgets|Agent Budgets]]: capping per-user and per-run model spend

**Hands-on project:** Ship one end-to-end vertical slice of your validated offer using managed auth and Stripe checkout, with hard API spend caps and a runnable verification script that proves the main flow works.

**You're done when:** A brand-new user can sign up, pay, complete the core workflow and get the promised result with zero manual intervention from you.

## Stage 5: Build one repeatable distribution channel

**What to learn:** How App Store conversion, faceless niche content, automated SEO/AEO engines, AI paid-ad loops and direct outreach turn a working product into steady revenue.

- [ ] [[startups/distribution-and-launch|Distribution and Launch]]: five concrete distribution playbooks and a seven-day launch checklist

**Hands-on project:** Pick **one** distribution channel that matches your product (direct outreach, niche content, ASO or an SEO/AEO blog loop) and run it consistently for 30 days, tracking weekly visits, signups, paid conversions and CAC.

**You're done when:** Your chosen channel brings at least 10 new paying customers in 30 days at a CAC payback under 6 months.

## Stage 6: Climb the services-to-product ladder

**What to learn:** How to use high-skill AI services and productized retainers for immediate cash flow and case studies, then extract repeatable scripts into recurring software.

- [ ] [[startups/services-to-product|Services to Product]]: the three-step ladder from AI freelancing to productized services and SaaS
- [ ] [[ai-infra/software-factory|Software Factory]]: automating routine maintenance and small fixes once revenue grows

**Hands-on project:** If you need faster cash flow or deeper domain insight, package one repeatable AI workflow you built as a fixed-price pilot ($1,000+) for two clients, document every manual step, and automate the single most repeated step into a subscription feature.

**You're done when:** Either your recurring product covers your monthly living expenses with healthy unit economics, or your productized service funds your runway while your software MRR grows month over month.
