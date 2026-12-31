---
title: Classic Brain Teasers
tags: [quant]
date: 2026-10-26
description: Worked puzzles on ropes, jugs, weighing, coins, and a fox on a circular lake.
---

These puzzles are small counting and measurement problems. Clock angles are on [[clocks|Clock Hands]]. Counting tools are on [[Probability]] and [[Expectation]]. Rough size estimates are on [[Fermi Estimation]].

## Two speeds on the same road

Two equal laps, one at 30 mph and one at 60 mph, average 40 mph, not 45. Add the times, then divide the total distance by that time:

```
2 / (1/30 + 1/60) = 40
```

The arithmetic mean of the two speeds, 45, ignores that the slow lap takes twice as long.

## Ropes

Two ropes each burn in 60 minutes, and the burn is not uniform, so folding a rope in half is not 30 minutes. Light A at both ends and B at one end. When A finishes, 30 minutes have passed, and B has 30 minutes left. Light B's other end then. The two flames consume that remainder in 15 minutes. The total is 45.

## Jugs

A 5-gallon jug and a 3-gallon jug can measure 4 gallons. Fill the 5, pour into the 3, empty the 3, pour the remaining 2 into the 3, fill the 5, and top up the 3. The 5-gallon jug now holds 4. Any amount that is a multiple of gcd(5, 3) = 1, up to the size of the larger jug, can be measured this way.

## Poison and bits

One bottle of 1,000 is poisoned, and the poison takes 24 hours to show. Number the bottles with 10 bits, because 2¹⁰ = 1024, which covers 1,000. Tester k drinks from every bottle whose bit k is set. After 24 hours the pattern of deaths is the binary number of the poisoned bottle. Ten testers are enough.

## Doubling from one unit

Start at 1 and double until you pass 1,000,000. Because 2¹⁰ is about 10³, twenty doublings reach 2²⁰ = 1,048,576, and nineteen do not. If each doubling is a win on a fair coin, that streak has probability 1/2²⁰.

## The fox on the shore

A fox runs the shore of a round lake four times as fast as you swim. Swim a circle at radius just under r/4 until you are opposite the fox, then swim straight to the shore. That straight leg is about 0.75r. In the same time the fox runs a half-circumference, πr, at four times your swim speed, which is about 0.785r of swimming. You reach the bank first.

## A discount read two ways

"12 dollars at 85 percent off" is 1.80 dollars if the price is reduced by 85 percent, and 10.20 dollars if you pay 85 percent of 12.

## Finding one heavier item

Twenty-seven items, one heavier, can be split with a balance in three weighings: 9-9-9, then 3-3-3, then 1-1-1. Each weighing has three outcomes, so w weighings distinguish 3^w cases. Three weighings distinguish 27.
