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
    as_of: "2026-11-27"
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
story_figures:
  roles:
    value: "14"
    source: https://github.com/simonvanlierde/credit-matrix/blob/20c0739a9a7ddfc15fcc1e47f483d44ee601bf85/README.md#L13
    as_of: "2026-12-02"
  gigabytes:
    value: "169"
    source: https://github.com/simonvanlierde/credit-matrix/blob/1a4ab4564ece7bb8abfc7082dd80c884c04c802e/census/README.md#L41
    as_of: "2026-12-02"
  statements:
    value: "700"
    source: https://github.com/simonvanlierde/credit-matrix/blob/1a4ab4564ece7bb8abfc7082dd80c884c04c802e/census/README.md#L675
    as_of: "2026-12-02"
  vote_model:
    value: "0.914"
    source: https://github.com/simonvanlierde/credit-matrix/blob/1a4ab4564ece7bb8abfc7082dd80c884c04c802e/census/README.md#L681
    as_of: "2026-12-02"
  vote_rules:
    value: "0.907"
    source: https://github.com/simonvanlierde/credit-matrix/blob/1a4ab4564ece7bb8abfc7082dd80c884c04c802e/census/README.md#L683
    as_of: "2026-12-02"
---

Many journals ask a paper to say who did what, using {roles} standard roles called CRediT. CRediT Matrix is a grid in the browser: tick the roles per author and it writes the statement. Co-authors can check their own row through a link, and everything stays in the browser. It was inspired by an existing Python tool, CRediT Generator.

The statement is one output of several. The app also draws a heatmap of who did what, and writes the files that journal submission systems take. The same logic runs as plug-ins for Pandoc, Quarto, MyST and Typst, so the statement can come straight from a manuscript's front matter.

Beside the app I ran a census of how published papers use the roles. It reads every open-access article in Europe PMC, {gigabytes} GB of them, and feeds a tab in the app that shows what is usual in your field.

Reading the roles out of free text is the hard part. The F-scores above measure agreement with the publishers' own tags, and the tags are sometimes wrong. On a later set of {statements} statements, labelled by a vote of language models, the model scores {vote_model} and the parser {vote_rules}.
