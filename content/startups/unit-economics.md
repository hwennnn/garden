---
title: Unit Economics
description: "Beginner guide to the numbers that decide whether an AI startup makes or loses money per customer: gross margin, CAC, churn, LTV, payback period and personal runway."
tags: [startups]
date: 2026-12-24
---

**Unit economics** measures how much money you make or lose on a single customer over time. Imagine selling an AI writing app for $29/month. If each customer burns $18/month in model API tokens, cancels after 3 months, and costs $80 in ads to acquire, you lose $47 on every signup. Growing faster only makes you lose money sooner.

## The numbers every founder should track

Every formula below uses plain monthly numbers:

- **ARPU (Average Revenue Per User):** total monthly revenue divided by active paying customers.
- **COGS (Cost of Goods Sold):** direct costs required to serve a customer, such as hosting, payment fees and AI model API tokens.
- **Gross Margin:** `(ARPU - COGS) / ARPU`. Classic SaaS usually lands at 70% to 80% gross margin, while AI companies often start at 50% to 60%, because every user query consumes paid tokens or GPU compute ([Finsight](https://www.gofinsight.com/blog/ai-startup-financial-model.html)).
- **CAC (Customer Acquisition Cost):** total marketing and sales spend divided by new paying customers won in that period.
- **Monthly Churn:** the percentage of paying customers who cancel in a month (for example, 5 out of 100 canceling = 5% churn).
- **LTV (Customer Lifetime Value):** total gross profit one average customer generates before canceling: `(ARPU × Gross Margin) / Monthly Churn`.
- **CAC Payback Period:** how many months it takes to earn back what you spent to acquire the customer: `CAC / (ARPU × Gross Margin)`.

## Worked example: unhealthy vs healthy $49/mo AI app

| Metric | Unhealthy app | Healthy app | Rule of thumb |
|---|---|---|---|
| **ARPU** | $49/mo | $49/mo | Price on value |
| **AI + payment COGS** | $24/mo (unbounded calls) | $9/mo (quotas + caching) | Keep COGS < 25% of ARPU |
| **Gross Margin** | 51% ($25/mo profit) | 82% ($40/mo profit) | Aim for 70%+ |
| **Monthly Churn** | 12% (avg stay ~8 mo) | 4% (avg stay 25 mo) | Under 5% for SMB SaaS |
| **LTV** | $25 / 0.12 = **$208** | $40 / 0.04 = **$1,000** | Higher retention beats ads |
| **CAC** | $150 | $200 | Track all ad + tool spend |
| **LTV : CAC** | **1.4 : 1** (danger) | **5.0 : 1** (strong) | Aim for **3 : 1** or better |
| **CAC Payback** | 6.0 months | 5.0 months | Under 12 months (under 6 if bootstrapped) |

Notice that cutting token waste and lowering churn from 12% to 4% raised LTV almost fivefold, from $208 to $1,000, without raising the price by a single dollar.

## Personal runway and the one-page operating manual

Business math sits on top of personal math. One practical framework measures financial freedom by **runway**, meaning how many months you could cover your expenses if your income stopped today ([source](https://x.com/Yooeec3/status/2130558065540018464), [original essay](https://x.com/antibearthesis/status/2130369758831034744)). Run a yearly **Wealth Day** to write a one-page Operating Manual listing your net worth, runway and savings rate, plus the rules you will follow when things go wrong. A longer personal runway means you can say no to a bad deal instead of taking it out of panic.

> [!important]
> Check gross margin after AI token costs and payment fees every month. Revenue without margin is just an expensive hobby.

Related: [[startups/pricing-and-packaging|Pricing and Packaging]], [[ai-infra/usage-metering|Usage Metering]], [[ai-infra/agent-budgets|Agent Budgets]].

## Sources

- [AI Startup Financial Model: Margins and Compute (Finsight)](https://www.gofinsight.com/blog/ai-startup-financial-model.html)
- [How to master the game of money: runway and the yearly Operating Manual](https://x.com/Yooeec3/status/2130558065540018464)
- [Original essay: How to master the game of money](https://x.com/antibearthesis/status/2130369758831034744)
