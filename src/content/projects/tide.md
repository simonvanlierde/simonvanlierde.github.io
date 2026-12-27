---
title: tide
description: "I built a period tracker that keeps every entry on your device and sends nothing anywhere. I tested it on the past records of {women} women in an open dataset. Once it had {cycles} or more earlier cycles to learn from, its next-period date was off by {tide_error} days on average, against {fixed_error} days for a fixed {fixed_cycle}-day cycle."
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
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L14
    as_of: "2026-11-11"
  cycles:
    value: "six"
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L66
    as_of: "2026-11-11"
  tide_error:
    value: "2.0"
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L66
    as_of: "2026-11-11"
  fixed_error:
    value: "2.6"
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L66
    as_of: "2026-11-11"
  fixed_cycle:
    value: "28"
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L54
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
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L6
    as_of: "2026-11-11"
  cycles_logged:
    value: "3,324"
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L14
    as_of: "2026-11-11"
  holdout_gain:
    value: "0.13"
    source: https://github.com/simonvanlierde/tide/blob/c9eecf8a12a138b7a80403b4a5c0bf1b2af647e2/docs/backtest.md#L110
    as_of: "2026-11-11"
---

Tide predicts your next period from the median length of your last {window} cycles. I wanted to know whether that beats the simplest guesses: the fixed cycle, and repeating the length of your last cycle.

So I ran the app's own code on a public dataset of {cycles_logged} cycles. Repeating the last cycle did only a little better than the fixed cycle, and the median beat both at every length of history.

I also tried other simple rules. The best one adds the fixed cycle to the median as one extra value. On people it had not been tuned on, it gained only {holdout_gain} days, and it pulls someone with long or short cycles away from their own history. So I kept the median.

Tide also estimates a fertile window. That part is untested, because the dataset has nothing to check it against.
