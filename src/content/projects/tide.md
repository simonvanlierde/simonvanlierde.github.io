---
title: tide
description: "A period tracker that keeps every entry on your device and sends nothing anywhere. On the past records of {people} people in an open dataset, its next-period prediction is off by {tide_error} days on average after {cycles} cycles, against {fixed_error} days for a fixed {fixed_cycle}-day cycle."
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
  people:
    value: "581"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md
    as_of: "2026-10-12"
  tide_error:
    value: "2.0"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md
    as_of: "2026-10-12"
  fixed_error:
    value: "2.6"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md
    as_of: "2026-10-12"
  fixed_cycle:
    value: "28"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md
    as_of: "2026-10-12"
  cycles:
    value: "six"
    source: https://github.com/simonvanlierde/tide/blob/main/docs/backtest.md#results
    as_of: "2026-10-18"
layer: tools-and-apps
threads:
  - tools-that-respect-people
serves:
  - public
stack:
  - React
  - Vite
  - Lingui
---
