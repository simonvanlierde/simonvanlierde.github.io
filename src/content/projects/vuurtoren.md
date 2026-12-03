---
title: vuurtoren
description: "I built Vuurtoren to plan financial independence and early retirement (FIRE) for a Dutch household. It forecasts a household's savings and net worth year by year under Dutch tax rules, and every tax figure in it is dated and cites its source. Your plan stays in a file on your machine, and the demo runs entirely in your browser."
repo: https://github.com/simonvanlierde/vuurtoren
language: python
first_release: "2026-10-21"
demo: https://simonvanlierde.com/vuurtoren/
artefact: web app
tags:
  - Python
  - TypeScript
  - WebAssembly
category: personal
order: 7
serves:
  - public
stack:
  - FastAPI
  - SQLAlchemy
  - PyO3
  - React
  - Vite
  - Tailwind CSS
  - Pyodide
story_figures:
  examples:
    value: "16"
    source: https://github.com/simonvanlierde/vuurtoren/tree/d44346a3352b3b23d2077820d3465230f915d262/tests/golden/box3
    as_of: "2026-10-21"
  users:
    value: "three"
    source: https://github.com/simonvanlierde/vuurtoren/blob/d44346a3352b3b23d2077820d3465230f915d262/docs/community-validation.md#L7
    as_of: "2026-12-01"
---

I wanted to see what a household's savings look like years ahead under Dutch tax rules. Most of the planning tools I found are built around US tax.

Vuurtoren has the Dutch rules in it: Box 3, the tax on savings and investments, mortgage interest, the transfer tax when you buy a home, the state pension age, and partners who are taxed together. It can also model a move to Austria, and the US tax that Americans living abroad still owe.

I checked its Box 3 calculation against {examples} of the tax office's worked examples. Where it does not match one to the euro, the test file says why. Before I call it confirmed, I want at least {users} people to compare it with their own figures.
