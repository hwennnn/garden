---
title: Online Data Migrations
description: Moving live data to a new table in four phases, dual writes, backfill, read cutover, and cleanup, with the checks to make before each next step.
tags: [databases, migrations, distributed-systems]
date: 2026-12-27
---

An **online migration** moves data to a new shape or a new table while the service keeps serving traffic. The common pattern is to write to both the old and new stores, copy the old data across, switch reads, switch writes, and only then delete the old data.

Think of moving a shop's stock list from a notebook to a spreadsheet while the shop stays open. For a while every sale is written in both places. Then someone copies the older notebook entries into the spreadsheet. Only after the two match do staff start looking things up in the spreadsheet.

Stripe describes this four-phase pattern for moving hundreds of millions of subscription records into their own table, without downtime ([Online migrations at scale](https://stripe.com/blog/online-migrations)).

## Why the change was needed

At first each customer had at most one subscription, stored on the customer record. Later customers could have several, stored as an array on the customer. As features grew, any change to subscriptions rewrote the whole customer record, and subscription queries had to scan customers. The fix was a separate subscriptions table ([Stripe](https://stripe.com/blog/online-migrations)).

Three things make such a migration hard: the number of records, the need to stay available, and the risk of missing a code path among thousands of lines ([Stripe](https://stripe.com/blog/online-migrations)).

## The four phases

```mermaid
flowchart TD
  P1[1: Dual write to old and new tables] --> BF[Backfill old records into the new table]
  BF --> CK1{Both stores match?}
  CK1 -->|no| BF
  CK1 -->|yes| P2[2: Switch reads to the new table]
  P2 --> P3[3: Switch writes to write new first, copy to old]
  P3 --> CK2{No code uses the old data?}
  CK2 -->|no| P3
  CK2 -->|yes| P4[4: Stop writing old data and delete it]
```

### Phase 1: Dual writes and backfill

**Dual writing** means every new write updates both the old and the new store. A **backfill** then copies records that existed before dual writing began.

1. Create the new table.
2. Start writing new records to both tables. Ramp up the share of records that are duplicated slowly, and watch operational metrics, because the extra write adds load.
3. Copy existing records lazily: when an old record is updated, copy it to the new table.
4. Backfill whatever remains.

**Check before moving on:** are any old records missing from the new table? Stripe found records to copy with an offline MapReduce job over database snapshots, so the search did not load the production database. It ran the job again after the backfill to confirm nothing was missing ([Stripe](https://stripe.com/blog/online-migrations)).

**What breaks if you backfill before dual writing:** records written or changed during the backfill can be missed or overwritten by older copies, and the new table drifts from the old one.

### Phase 2: Switch reads

Once both stores hold the same data, reads move to the new table. Before switching, Stripe compared the two using GitHub's Scientist, a Ruby library that runs two code paths and reports when their results differ. It read from both tables and raised an alert on any mismatch. Errors in the experimental path did not affect the rest of the application ([Stripe](https://stripe.com/blog/online-migrations)).

**Check before moving on:** do reads from both tables agree in production, including edge cases?

**What breaks if you switch reads too early:** users see missing or stale records that exist only in the old table.

### Phase 3: Switch writes

Until now, writes went to the old store and were copied to the new one. The order flips: write to the new store first, then copy to the old one. Both stores stay consistent, so the change can roll out one code path at a time ([Stripe](https://stripe.com/blog/online-migrations)).

Changing every place that updates subscriptions was the hardest part, because the logic spanned thousands of lines across services. Stripe split it into the smallest units possible and used Scientist again to catch inconsistencies ([Stripe](https://stripe.com/blog/online-migrations)).

**Check before moving on:** does any code still read or write the old field? Stripe made access to the old subscriptions array raise an error, so leftover uses showed up loudly.

### Phase 4: Remove old data

When no code depends on the old data, stop writing to the old store. The new table becomes the source of truth. Stripe emptied the old array lazily whenever a subscription was loaded, then ran a final job to find and delete anything left ([Stripe](https://stripe.com/blog/online-migrations)).

## What made it safe

- A fixed sequence of phases that kept the service running.
- Offline processing for large scans.
- Incremental changes, never more than a few hundred lines of code at once.
- Comparisons in production that alerted on a single inconsistent record.

([Stripe](https://stripe.com/blog/online-migrations))

> [!important]
> Keep both stores in sync at every step, and keep a way back until reads and writes have both moved. Delete the old data last.

Related: [[expand-contract-migrations|Expand-Contract Migrations]], [[production-scaling-case-studies|Production Scaling Case Studies]], [[change-data-capture|Change Data Capture]].

## Sources

- [Online migrations at scale (Stripe)](https://stripe.com/blog/online-migrations)
- [Scientist (GitHub)](https://github.com/github/scientist)
