---
title: Referrals and Cold Outreach
description: "How to get warm referrals and write short, high-reply cold emails to founders and engineering managers."
tags: [career, interviews]
date: 2026-12-24
---

Direct outreach means contacting a hiring manager, founder, or engineer on the team instead of waiting passively in an application portal. Portals sort you into a long queue; a clear message puts you into a conversation.

For example, applying online to a 15-person startup may go unread for weeks because the founder has no full-time recruiter. Sending a 100-word email to that founder pointing to a bug you noticed in their onboarding flow and a related tool you built often gets a same-day reply.

## Warm referrals vs cold outreach

Pick the path that fits the company's size:

| Company size | Best entry path | Why |
|---|---|---|
| Under ~30 people | Cold email to founder + engineering lead | Founders read their own inbox and can create a role for the right builder |
| 30–300 people | Referral or direct note to the hiring manager | Managers own headcount and scan referrals ahead of portal traffic |
| 300+ people | Employee referral through the internal portal | Referrals usually guarantee a human recruiter review instead of automated filtering |

```mermaid
flowchart TD
  S[Target company] -->|Under 30 people| C[Cold email founder and eng lead]
  S -->|30 to 300 people| M[Referral or hiring manager note]
  S -->|300+ people| R[Employee referral + apply online]
  C --> F[Follow up on day 4 and day 9]
  M --> F
  R --> P[Recruiter screen]
```

## How to ask for a referral

Make it effortless for the referrer to say yes in two minutes. Send one short message that includes:

1. **The exact role link** (never make them search the careers page).
2. **Two concrete bullets** showing why you fit that specific team.
3. **Your resume PDF** and a short blurb they can paste directly into their referral form.
4. **An easy out** ("No worries at all if you don't have time or aren't comfortable referring").

Ask people who have seen your work first—former teammates, classmates, or open-source maintainers—before messaging strangers.

## The cold-email playbook for startups

Two practical outreach write-ups—[this founder outreach breakdown](https://x.com/hridaykadam/status/2113325936548651483) and [this early-stage hiring article](https://x.com/karthikponna19/status/2122648033951396348)—converge on the same structure:

1. **Target the right window**: pick startups that raised a seed round roughly 2 to 9 months ago and still have fewer than 30 people. Fresh funding means active hiring, and below 30 people the founder still checks email directly.
2. **Message two decision-makers per company**: reach both the founder and the lead of the function you want (for example, CTO or engineering lead).
3. **Use the product first**: sign up, read the docs, or inspect the public repo so your first line proves you actually care about what they build.
4. **Answer three questions in 90 to 150 words**:
   - **Why them?** Open with one specific observation about their product or recent milestone, not about yourself.
   - **Who are you and what is your proof?** Link one real project, PR, or measurable result. Skip buzzwords and attachments on the first email.
   - **What is the ask?** End with one low-friction question ("Worth a 15-minute chat?" or "What engineering roles are hardest to fill right now?").
5. **Follow up politely, then stop**: send one short reply in the same thread after 4 days and a final one around day 9. Founders are busy, so many replies arrive on a follow-up. After two follow-ups, move on.

## Worked cold-email template

```text
Subject: Question about [Product]'s webhook retries

Hi [Name],

I tried [Product] this week and noticed webhook delivery retries pause after a single timeout. Congrats on the recent seed round.

I am a backend engineer who spent the last two years building event pipelines in Go and Postgres. Last month I built an open-source retry queue with dead-letter inspection used by ~30 developers ([link]).

Are you hiring engineers for the core platform team right now? Happy to share more or do a quick 15-minute chat.

Best,
[Your Name]
[GitHub / Portfolio link]
```

Notice what is missing: no life story, no PDF attachment, no vague praise, and no list of 15 languages. Every sentence earns its place.

> [!important]
> Treat silence as a normal part of the funnel, not a personal verdict. Reaching 25 well-picked startups (about 50 tailored emails) with one or two polite follow-ups typically yields several real conversations even at an 8–15% reply rate.

## Sources

- [Cold-emailing founders playbook (@hridaykadam)](https://x.com/hridaykadam/status/2113325936548651483)
- [How to get hired at early-stage startups (@karthikponna19)](https://x.com/karthikponna19/status/2122648033951396348)
