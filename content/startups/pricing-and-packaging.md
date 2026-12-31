---
title: Pricing and Packaging
description: Beginner guide to value-based pricing, recurring revenue models, three-tier packaging, and keeping AI inference costs from wiping out profit.
tags: [startups]
date: 2026-12-24
---

**Pricing** is how much you charge; **packaging** is what features or limits sit inside each plan. Compare two paths to $1,000 in **MRR** (monthly recurring revenue, the predictable subscription money you collect every month): selling a $9/month tool to 112 hobbyists who send dozens of support tickets, or selling a $99/month tool to 11 small businesses that save five hours a week. Same revenue, a tenth of the support load.

## Core pricing terms

- **Cost-plus pricing:** taking what it costs you to run the product (servers, AI tokens) and adding a small markup. Beginners default to this and undercharge.
- **Value-based pricing:** charging a fraction (often 10–20%) of the money or time you save the customer. If your tool saves a clinic $1,000/month in staff hours, $99–$199/month feels cheap to them.
- **ARR (annual recurring revenue):** MRR multiplied by 12.

## Why beginners underprice

Most first-time builders price at $5–$10/month because they feel nervous asking for more. As Patrick McKenzie argues in [Why Your Customers Would Be Happier If You Charged More](https://www.kalzumeus.com/2012/09/21/ramit-sethi-and-patrick-mckenzie-on-why-your-customers-would-be-happier-if-you-charged-more/), higher prices filter for serious buyers, give you revenue to improve the product, and signal quality. If nobody ever complains that your price is too high, you are almost certainly leaving money on the table.

## Choosing a pricing model

| Model | How it works | Best for | Watch out for |
|---|---|---|---|
| **Flat subscription** | Fixed monthly or annual fee | Simple tools with predictable usage | Heavy AI users burning your API budget |
| **Usage / credits** | Pay per run, document or token pack | AI workflows with variable compute cost | Buyers fearing surprise bills; add soft caps |
| **Hybrid (base + usage)** | Monthly fee including a set quota, plus overages | Most AI SaaS products | Keep the meter simple (e.g. "500 reports", not raw tokens) |
| **Retainer + rev-share** | Base fee plus a % of revenue generated | Done-for-you growth or AI agency offers | Needs clear attribution rules up front ([source](https://x.com/WritesToProfit/status/2130650419999252895)) |

For the backend mechanics of tracking credits and preventing double charges, see [[ai-infra/usage-metering|Usage Metering]] and [[system-design/payments|Payments]].

## Three-tier packaging template

Offer three clear tiers so buyers compare your plans against each other instead of deciding "buy or leave":

- **Starter ($29/mo):** solo user, core workflow, strict monthly AI quota (for example, 100 runs).
- **Pro ($79/mo — recommended):** higher quota (500 runs), priority speed, exports or integrations. Most serious buyers pick the middle tier.
- **Team ($199/mo):** shared workspace, 5 seats, 2,000 runs, email support.

Always offer an **annual plan** (for example, "2 months free" — 10 months paid up front). Annual cash funds your marketing immediately and cuts monthly cancellations.

## Protecting AI margins

Every LLM call costs real money. Before launching a tier, calculate your worst-case user: if a Pro customer uses 100% of their 500-run quota and each run costs $0.04 in model API calls, your compute cost is $20 against $79 in revenue (75% margin). Never sell "unlimited AI" on a flat $19 plan without rate limits or cheaper model routing ([[ai-infra/agent-budgets|Agent Budgets]]).

> [!important]
> Price on the value of the outcome, cap AI usage per tier in plain units users understand, and raise prices for new customers whenever conversion stays high.

Related: [[startups/unit-economics|Unit Economics]], [[startups/validating-demand|Validating Demand]], [[ai-infra/usage-metering|Usage Metering]].

## Sources

- [Why Your Customers Would Be Happier If You Charged More (Kalzumeus)](https://www.kalzumeus.com/2012/09/21/ramit-sethi-and-patrick-mckenzie-on-why-your-customers-would-be-happier-if-you-charged-more/)
- [Revenue-share pricing on high-ticket offers](https://x.com/WritesToProfit/status/2130650419999252895)
