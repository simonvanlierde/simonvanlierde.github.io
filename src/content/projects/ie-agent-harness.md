---
title: ie-agent-harness
description: "An AI coding agent can change an LCA model and report a number that looks fine and is wrong. This teaching example keeps a reference answer worked out by hand ({golden} kg CO2e for {steel} kg of steel), a mass balance and a git hook that refuses a commit changing the reference unless a person approves it, around a toy matrix LCA with {processes} processes and made-up numbers. The README shows what each check catches and misses. A student exercise is proposed, and no course uses it yet."
repo: https://github.com/simonvanlierde/ie-agent-harness
artefact: teaching example
language: python
stage: model-and-assess
kind: check-or-standard
stack:
  - NumPy
tags:
  - Python
  - AI agents
  - LCA
  - pre-commit
category: minor
order: 4
figures:
  processes:
    value: "two"
    source: https://github.com/simonvanlierde/ie-agent-harness#what-the-model-is
    as_of: "2026-12-02"
  steel:
    value: "100"
    source: https://github.com/simonvanlierde/ie-agent-harness#what-the-model-is
    as_of: "2026-12-02"
  golden:
    value: "211.4"
    source: https://github.com/simonvanlierde/ie-agent-harness#what-the-model-is
    as_of: "2026-12-02"
---
