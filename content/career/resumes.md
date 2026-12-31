---
title: Engineering Resumes and Proof of Work
description: "How to write a one-page software engineering resume that survives a 6-second scan, plus how public proof of work backs up every claim."
tags: [career, interviews]
date: 2026-12-24
---

An engineering resume is a one-page index of evidence that you can build and ship software. Its only job is to earn a first conversation, not to list every library you have ever imported.

Imagine a hiring manager scanning 200 resumes in an evening. They spend about six seconds on the first pass, looking at your most recent role, your top two bullets, and any link to real work. If those lines read like a generic job description, the page goes straight into the reject pile.

## Pass the 6-second scan and ATS

Most mid-size and large companies route applications through an **ATS** (Applicant Tracking System), software that parses your PDF into plain text fields for recruiters to search. Complex layouts break that parser.

- **One page** unless you have a decade or more of experience.
- **Single column, plain font, standard headings** (Experience, Projects, Skills, Education). Skip tables, text boxes, icons, and skill-rating bars.
- **Export as a selectable-text PDF**, never a scanned image. Copy-paste the PDF into a plain text editor to confirm the reading order stays intact.
- **Put your strongest signal near the top**: recent engineering roles first; if you are a student or new graduate, put Education and your best shipped projects near the top.

## Write bullets with the XYZ formula

A weak bullet states a duty ("Worked on the payments backend"). A strong bullet uses the **XYZ formula**: **Accomplished X, as measured by Y, by doing Z**. Start with an active verb, give a concrete number when you have one, and name the technical mechanism.

| Weak bullet (duty) | Strong bullet (XYZ) |
|---|---|
| Worked on backend APIs and improved performance. | Cut checkout API p95 latency from 420 ms to 110 ms by adding a Redis read-through cache and removing an N+1 SQL query. |
| Helped migrate services to containers. | Reduced deploy rollback time from 25 minutes to under 2 minutes by containerizing 6 services with health checks and automated blue-green deploys. |
| Built a search feature for internal docs. | Built a hybrid keyword and vector search tool used by 40 support engineers, cutting median ticket lookup time by 35%. |

Never invent numbers. If you do not have a latency or revenue metric, use a real operational number: users served, requests per second, tests added, or hours saved per week.

## Show proof of work, not skill lists

Early-stage teams in particular hire for **proof of work** rather than a long list of technologies, as detailed in [this early-stage hiring article](https://x.com/karthikponna19/status/2122648033951396348). Listing 20 frameworks proves little; linking to one small tool with 20 real users proves you can spot a problem, ship a fix, and respond to feedback.

- **Curate your GitHub**: three documented, working projects beat thirty half-finished tutorials. Give each project a clear README stating the problem, architecture, how to run it, and what broke along the way.
- **Ship to real users**: a browser extension, CLI tool, bot, or library that even a handful of people rely on carries far more weight than a clone of a famous app.
- **Land clean open-source PRs**: contributing bug fixes or tests to active repositories shows you can read unfamiliar code and pass review. Tooling like [ASu-skills](https://github.com/Hisn00w/ASu-skills) (shared in [this post](https://x.com/pepetanyahu/status/2092846427059933596)) helps find compliant issues and drill your own resume claims.

## Self-audit before you send

Before applying, run a blunt review—either with a peer or using a harsh critique prompt like [this 6-second hiring-manager audit](https://x.com/suraj_sharma14/status/2113744776075903461):

- [ ] What are the top three reasons a busy manager would reject this page in 6 seconds?
- [ ] Which lines sound impressive but say nothing concrete?
- [ ] Does every top bullet name both the outcome and the technical change?
- [ ] Are all links (GitHub, live demos, writing) clickable and working?
- [ ] Could you defend every single word on the page in a 10-minute technical question?

> [!important]
> Cut any bullet you cannot explain down to the code, trade-offs, and failure modes. One exaggerated line destroys trust across the whole resume.

## Sources

- [Tech Interview Handbook — Resume Guide](https://github.com/yangshun/tech-interview-handbook)
- [How to get hired at early-stage startups (@karthikponna19)](https://x.com/karthikponna19/status/2122648033951396348)
- [6-second hiring-manager resume audit prompt (@suraj_sharma14)](https://x.com/suraj_sharma14/status/2113744776075903461)
- [Open-source PR workflow and resume grilling (@pepetanyahu)](https://x.com/pepetanyahu/status/2092846427059933596)
- [ASu-skills repository on GitHub](https://github.com/Hisn00w/ASu-skills)
