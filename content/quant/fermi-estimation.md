---
title: Fermi Estimation
tags: [quant]
date: 2026-10-26
description: Break a quantity into factors, compute in powers of ten, and check by a second route.
aliases: [Fermi, volume scaling]
---

A Fermi estimate breaks a quantity into factors you can guess, computes in powers of ten, and checks the result by a second route. The goal is a range, not the true number.

## How to build one

1. Name the unit and the region, and pick one meaning of the question.
2. Write the quantity as a product, like population × fraction × rate, or providers × capacity.
3. Round every factor. Multiply the leading digits and add the powers of ten.
4. Check it a second way, for example supply against demand.
5. Give a range and say which factor you trust least.

Example: 3×10⁴ × 4×10³ = 12×10⁷ ≈ 10⁸.

Little's law is one of those products. The number of items in a system equals the arrival rate times the time spent in the system. Pregnancies are the usual illustration: people × births per person × length of a pregnancy.

## Worked sizes

Canada's lakes, taking about 10 million km², half of it lake-dense, and 0.2–0.5 lakes per km² above about a hectare, come to about 1.5 million. A public figure near 2 million depends on the size cutoff.

Domino's yearly sales can be guessed at about 20 billion dollars. The real fiscal 2025 figures: 20.1 billion dollars of global retail sales across 22,142 stores, but company revenue of only 4.94 billion dollars. The gap is because franchisees own almost all the stores, and their sales are not the company's revenue. Be clear which of the two numbers you are estimating.

Pregnant women in the UK: about 69 million people, about 10 births per 1,000, and a pregnancy of about 0.75 year, so about 500,000, plus pregnancies that do not end in a live birth.

Dentists in New York City:

| Factor | Guess |
|---|---|
| People | 8.3 million |
| Share who see a dentist | 60% |
| Visits per person per year | 2 |
| Visits per year | about 10 million |
| Visits one dentist handles per year | about 2,000 |
| Dentists | 10 million / 2,000 ≈ 5,000 |

## Volume

Lengths scale by k, areas by k², and volumes by k³. A 6 lb cube with every side doubled weighs 48 lb, because volume, and so weight, scales by 2³ = 8. The common mistake is 12 lb, which only doubles one length. For a sphere, (4/3)πr³ takes the radius. Plugging in the diameter makes the answer 8× too big. 1 m³ = 10⁶ cm³ = 1,000 L.

| Packing | Fill |
|---|---|
| Cubic grid | π/6 ≈ 52% |
| Poured, random | ≈ 64% |
| Face-centred cubic | π/(3√2) ≈ 74% |

A painted n×n×n cube has 8 corners with 3 painted faces, 12(n−2) edges with 2, 6(n−2)² face cubes with 1, and (n−2)³ unpainted cubes. Those four counts sum to n³. The corner count is 8 for every n ≥ 2.

Round anchors worth keeping: the world about 8.2 billion, the United States about 340 million, Singapore about 6 million, New York City about 8.3 million, about 3.15×10⁷ seconds in a year, 252 US trading days, and the speed of light 3×10⁸ m/s. A golf ball is about 4.27 cm across. A ping-pong ball is about 4.0 cm.

## Sources

- [Domino's fourth quarter and fiscal 2025 results](https://www.sec.gov/Archives/edgar/data/1286681/000119312526062313/dpz-ex99_1.htm)
