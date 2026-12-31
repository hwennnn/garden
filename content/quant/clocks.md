---
title: Clock Hands
tags: [quant]
date: 2026-10-26
description: Speeds of the hour and minute hands, and how to compute the angle between them.
aliases: [Clocks, Clock Hands]
---

The angle between clock hands comes from two speeds. The minute hand turns 360° in 60 minutes, so 6° per minute. The hour hand turns 30° per hour, so 0.5° per minute. Each minute the minute hand gains 5.5° on the hour hand.

## Where each hand is

Use hours `h` from 0 to 11 and minutes `m`.

```
minute = 6m
hour   = 30h + 0.5m
gap    = |minute - hour|
angle  = gap            if gap ≤ 180
         360 - gap      otherwise
```

The easy mistake is leaving the hour hand on its numeral. It keeps moving, half a degree every minute.

## Worked examples

| Time | Minute hand | Hour hand | Angle |
|---|---|---|---|
| 5:15 | 6 × 15 = 90° | 30 × 5 + 0.5 × 15 = 157.5° | 67.5° |
| 3:25 | 6 × 25 = 150° | 30 × 3 + 0.5 × 25 = 102.5° | 47.5° |

At 5:15, freezing the hour hand on the 5 would put it at 150° and give 60°. The real answer is 7.5° more, because the hour hand moved during those 15 minutes.

## When do the hands next meet?

At 5:00 the hour hand is 150° ahead. The minute hand closes that gap at 5.5° per minute:

```
150 / 5.5 = 300/11 ≈ 27.27 minutes
```

That is about 27 minutes and 16 seconds, so the hands meet at about 5:27:16.

## How often do they overlap?

In 12 hours the minute hand gains 5.5° × 720 = 3,960° on the hour hand. That is 11 full laps, so the hands overlap 11 times every 12 hours and 22 times a day.
