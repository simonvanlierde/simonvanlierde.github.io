---
title: vuurtoren
description: "A FIRE and net-worth planner for Dutch households. Its tax engine covers Box 3, mortgage interest, transfer tax and fiscal partners, and every tax figure is dated and cites its source. The plan stays in a file on your machine, and a browser build runs the same Python engine client-side."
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
---

I wanted to see what a household's savings look like years ahead under Dutch tax rules. Most of the planning tools I found are built around US tax.

Vuurtoren projects the money year by year with the Dutch rules in it: the wealth tax (Box 3), mortgage interest, the state pension age. It also covers parts of the Austrian rules and the extra ones for Americans abroad.

I checked its Box 3 calculation against 16 of the tax office's worked examples. Six come out to the euro, and each of the other ten has a written reason for the difference. The docs ask three independent users to compare it with their own figures, and none has done so yet.
