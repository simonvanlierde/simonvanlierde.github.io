---
title: credit-matrix
line: "Author contribution roles for papers"
description: "Co-authors fill in who did what on a paper with the CRediT roles and export it as JATS4R XML. A Python tool beside it reads the roles from open-access papers. On {held_out} papers it never trained on, a small fine-tuned model matched the publishers' own role tags better than my rule-based parser (F-score {score_model} against {score_rules}) and better than a mid-sized open language model given no examples ({score_llm}). On a smaller set of labels voted by three language models, the parser and the model were about equal."
repo: https://github.com/simonvanlierde/credit-matrix
language: typescript
first_release: "2026-06-29"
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
  score_model:
    value: "0.899"
    source: https://github.com/simonvanlierde/credit-matrix/blob/main/census/README.md
    as_of: "2026-11-19"
  score_rules:
    value: "0.877"
    source: https://github.com/simonvanlierde/credit-matrix/blob/main/census/README.md
    as_of: "2026-11-19"
  score_llm:
    value: "0.862"
    source: https://github.com/simonvanlierde/credit-matrix/blob/main/census/README.md
    as_of: "2026-11-19"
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
