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
story_figures:
  window:
    value: "six"
    source: https://github.com/simonvanlierde/tide/blob/aac36d6c867caad4e33fd771e0897166068ffc49/docs/backtest.md#L6
    as_of: "2026-11-12"
  cycles_logged:
    value: "3,324"
    source: https://github.com/simonvanlierde/tide/blob/aac36d6c867caad4e33fd771e0897166068ffc49/docs/backtest.md#L14
    as_of: "2026-11-12"
  last_full:
    value: "2.58"
    source: https://github.com/simonvanlierde/tide/blob/aac36d6c867caad4e33fd771e0897166068ffc49/docs/backtest.md#L66
    as_of: "2026-11-12"
  last_all:
    value: "3.69"
    source: https://github.com/simonvanlierde/tide/blob/aac36d6c867caad4e33fd771e0897166068ffc49/docs/backtest.md#L64
    as_of: "2026-11-12"
  holdout_gain:
    value: "0.13"
    source: https://github.com/simonvanlierde/tide/blob/aac36d6c867caad4e33fd771e0897166068ffc49/docs/backtest.md#L110
    as_of: "2026-11-12"
---

Tide is a period tracker that keeps every entry on the device. It predicts the next period from the median length of your last {window} cycles.

I tested that on a public dataset of {cycles_logged} cycles. With {window} or more earlier cycles to learn from, repeating the last cycle is off by {last_full} days on average, between Tide and the fixed cycle. Over all predictions, including the early ones with little history, repeating the last cycle is off by {last_all} days, again between Tide and the fixed cycle. A rule with the fixed cycle added as a reference gained {holdout_gain} days, so I kept the median.

The fertile window is untested.
