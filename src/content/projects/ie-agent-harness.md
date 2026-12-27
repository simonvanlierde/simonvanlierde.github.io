---
title: ie-agent-harness
description: "I built a teaching example for checking the work of AI coding agents on a life cycle assessment (LCA), a model for estimating environmental impacts. The toy model uses made-up data for {processes} processes, with a reference answer worked out by hand: {golden} kg of carbon dioxide equivalent for {steel} kg of steel. No course uses it yet."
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

Say an agent changes how a model converts methane to its climate impact. The material going in and out still adds up, but the footprint is wrong. In [the worked example](https://github.com/simonvanlierde/ie-agent-harness/blob/d0898b57754cb2d6e1fd41757fb4774d00efc861/README.md#L86-L105), only the hand-calculated answer catches that mistake. Change the amount of methane a process emits instead and the mass balance can tell you which process is out of balance.

The example ends by changing the model and the expected answer together. The tests pass, which is exactly the problem. [With the commit hook installed, Git refuses to save the reference change unless approval is marked](https://github.com/simonvanlierde/ie-agent-harness/blob/d0898b57754cb2d6e1fd41757fb4774d00efc861/README.md#L100-L117). That mark doesn't prove who approved. On a shared repository, require human review before merging, including changes to the check itself.
