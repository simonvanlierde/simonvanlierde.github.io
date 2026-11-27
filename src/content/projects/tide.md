---
title: tide
description: "A period tracker that keeps every entry on your device and sends nothing anywhere. I tested it on the past records of {women} women in an open dataset. Once it had {cycles} or more earlier cycles to learn from ({full_window} predictions), its next-period date was off by {tide_error} days on average, against {fixed_error} days for a fixed {fixed_cycle}-day cycle. Over all {all} predictions, short histories included, it was off by {all_error} days, against {all_fixed} for the fixed cycle."
repo: https://github.com/simonvanlierde/tide
language: typescript
first_release: "2026-07-06"
demo: https://tide.duinlab.nl
artefact: web app
tags:
  - React
  - TypeScript
  - PWA
links:
  - label: Backtest
    url: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md
category: personal
tooling:
  - project-templates
  - jsonvet
order: 3
figures:
  women:
    value: "581"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#dataset
    as_of: "2026-11-11"
  cycles:
    value: "six"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-11-11"
  full_window:
    value: "580"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-11-11"
  tide_error:
    value: "2.0"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-11-11"
  fixed_error:
    value: "2.6"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-11-11"
  fixed_cycle:
    value: "28"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#method
    as_of: "2026-11-11"
  all:
    value: "3,144"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-11-11"
  all_error:
    value: "3.4"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-11-11"
  all_fixed:
    value: "3.8"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-11-11"
serves:
  - public
stack:
  - React
  - Vite
  - Lingui
---

Tide is a period tracker that keeps every entry on the device. It predicts the next period from the median length of your last six cycles.

I tested that on a public dataset of 581 women and 3,324 cycles. Once it has six cycles to learn from, it is off by 2.00 days on average. Assuming 28 days is off by 2.61, and repeating the last cycle by 2.58. Over all predictions, including the early ones with little history, the three are off by 3.37, 3.84 and 3.69 days. A rule with a 28-day reference added gained 0.13 days, so I kept the median.

The fertile window is untested.
