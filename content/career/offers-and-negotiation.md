---
title: Offers, Equity, and Negotiation
description: "How software engineering compensation packages work—base, bonus, RSUs, stock options, vesting—and how to negotiate calmly."
tags: [career, interviews]
date: 2026-12-24
---

An engineering offer is a bundle of cash, equity, and terms whose real value depends on liquidity, vesting rules, and risk—not just the headline number. Understanding every piece lets you compare offers fairly and negotiate without guesswork.

Consider two offers: Company A offers \$160,000 base salary plus \$40,000/year in public stock (RSUs). Company B (a seed-stage startup) offers \$170,000 base plus 0.25% in stock options. Company A pays \$160,000/year in cash salary. Its \$40,000/year of RSUs is estimated equity value: those shares only become sellable as they vest, and their value moves with the stock price. Company B's equity could be worth \$0 if the startup fails or much more if it exits years later. Comparing them requires understanding how equity works.

## Total compensation components

**Total compensation (TC)** is your annualized pay across four buckets:

| Component | Liquid today? | How it works |
|---|---|---|
| **Base salary** | Yes | Fixed cash paid on every paycheck; drives future raises and percentage bonuses |
| **Cash bonus / sign-on** | Yes | Annual performance target (often 10–20%) or one-time cash on joining (often with a 1-year clawback if you leave early) |
| **RSUs** (Restricted Stock Units) | Only after vesting at public firms | Actual shares granted on a schedule; taxed as ordinary income when they vest |
| **Stock options** (ISO / NSO) | Rarely (private) | The *right* to buy shares later at a fixed **strike price** (exercise price); valuable only if the future share price exceeds the strike price |

In major hubs, seed-stage generalist engineering packages can span wide bands—for instance, \$150K–\$400K base plus equity depending on experience and role, as seen in [this seed-stage recruiting snapshot](https://x.com/demiyang12/status/2131072491904778406). Always check current, verified level data on [Levels.fyi](https://www.levels.fyi/) rather than relying on outdated anecdotes.

## Equity terms you must check before signing

Private-company equity has mechanics that can change its real value by an order of magnitude (explained in full in [The Holloway Guide to Equity Compensation](https://www.holloway.com/g/equity-compensation/about)):

- **Vesting schedule and cliff**: the standard schedule is 4 years with a **1-year cliff**, meaning 0% vests if you leave before 12 months, 25% vests at month 12, and the rest vests monthly or quarterly.
- **Ownership percentage, not just share count**: "10,000 options" means nothing without the total fully diluted share count. Ask for both the percentage of the company and the latest preferred share price. Options usually buy **common shares**. The preferred share price is what investors paid for preferred shares, which is a different class.
- **Strike price and 409A valuation**: a **409A valuation** is an independent estimate of what a common share is worth. It is not the preferred price investors paid. Your profit per option, before taxes, is `max(0, common-share proceeds per share - strike price)`. The `max(0, ...)` matters because you would not exercise an option if the common shares pay less than the strike. If the strike price is close to the current common-share value, the upside is smaller. In a sale, preferred investors can be paid first, so common shares may receive less than the preferred price suggests.
- **Post-termination exercise window (PTEW)**: many startups give only 90 days after you leave to buy your vested options—sometimes requiring tens of thousands of dollars in cash plus taxes—or you forfeit them. Ask whether the company offers an extended window (such as 5–10 years).
- **Dilution**: future funding rounds issue new shares, reducing your percentage ownership (though ideally making each share worth more).

## How negotiation actually works

Hiring an engineer is expensive for a company—recruiting, interviewing, and onboarding cost far more than a 5–15% compensation adjustment. As Patrick McKenzie explains in [Salary Negotiation: Make More Money, Be More Valued](https://www.kalzumeus.com/2012/01/23/salary-negotiation/), polite, data-backed negotiation is normal business behavior and almost never causes a reasonable employer to rescind an offer.

```mermaid
flowchart LR
  A[Receive written offer] --> B[Ask for 3 to 5 days to review]
  B --> C[Benchmark on Levels.fyi and compare alternatives]
  C --> D[Send one calm, specific counter-proposal]
  D --> E[Confirm final terms in writing]
```

Follow five rules:

1. **Delay giving a number early**: if asked for salary expectations during an initial screen, ask for the role's budgeted band first.
2. **Never accept or counter on the spot**: thank the recruiter enthusiastically, ask for the full offer in writing, and take a few days to review.
3. **Anchor to market data and competing options**: cite verified market ranges for the level and any other active loops or offers honestly—never fabricate a competing offer.
4. **Negotiate the whole package**: if base salary hits the top of a band, recruiters often still have room on sign-on bonus, equity grant, start date, or level.
5. **Make one clear ask**: bundle your requests into a single respectful email or call instead of nickel-and-diming across five rounds.

## Worked counter-offer script

```text
Hi [Recruiter Name],

Thank you for sending the offer over—I really enjoyed meeting the team and am excited about the backend platform work.

After reviewing the package against market data for this level and another process I am wrapping up, I would love to make this work if we can get closer to $185,000 base or add a $20,000 sign-on bonus alongside the equity grant.

Is there flexibility to look at that with the team? If we can land near there, I am ready to sign promptly.

Best,
[Your Name]
```

> [!important]
> Value private startup equity conservatively when paying real bills. Make sure the base cash covers your living costs comfortably even if the equity ends up worth zero.

## Sources

- [Patrick McKenzie — Salary Negotiation: Make More Money, Be More Valued](https://www.kalzumeus.com/2012/01/23/salary-negotiation/)
- [The Holloway Guide to Equity Compensation](https://www.holloway.com/g/equity-compensation/about)
- [Levels.fyi — Verified Tech Compensation Benchmarks](https://www.levels.fyi/)
- [Seed-stage generalist SWE compensation bands (@demiyang12)](https://x.com/demiyang12/status/2131072491904778406)
