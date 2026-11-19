---
title: credit-matrix
description: "Co-authors fill in who did what on a paper with the CRediT roles and export it as JATS4R XML. A Python tool beside it reads the roles from open-access papers. On {held_out} papers it never trained on, a small fine-tuned model scored higher than my rule-based parser and a large language model given no examples."
repo: https://github.com/simonvanlierde/credit-matrix
demo: https://credit.duinlab.nl
artefact: web app
tags:
  - TypeScript
  - Vite
  - Python
  - DuckDB
  - machine learning
links:
  - label: CRediT census
    url: https://github.com/simonvanlierde/credit-matrix/blob/main/census/README.md
tooling:
  - citesync
featured: true
order: 5
figures:
  held_out:
    value: "27,874"
    source: https://github.com/simonvanlierde/credit-matrix/blob/main/census/README.md
    as_of: "2026-10-27"
layer: tools-and-apps
threads:
  - open-and-fair-research-software
  - tools-that-respect-people
serves:
  - researchers
could_serve:
  - builders
stage: publish-and-reuse
kind: tool
stack:
  - React
  - Vite
  - Tailwind CSS
  - Zustand
  - Lingui
  - pdf-lib
  - DuckDB
---
