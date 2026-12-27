---
title: credit-matrix
line: "Author contribution roles for papers"
description: "I built a grid where co-authors record who did what on a paper, with CRediT, the standard list of contributor roles that journals ask for, and export the statement. A small model I fine-tuned reads those roles out of published papers. On {held_out} papers it never saw in training, it agreed with the publishers' own role tags with an F-score of {score_model}, where one means a perfect match. My rule-based parser scored {score_rules}."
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
    source: https://github.com/simonvanlierde/credit-matrix/blob/30aea0551aac85eb22d4b276f41c445068624d20/census/README.md#L555
    as_of: "2026-12-02"
  score_model:
    value: "0.899"
    source: https://github.com/simonvanlierde/credit-matrix/blob/30aea0551aac85eb22d4b276f41c445068624d20/census/README.md#L562
    as_of: "2026-12-02"
  score_rules:
    value: "0.877"
    source: https://github.com/simonvanlierde/credit-matrix/blob/30aea0551aac85eb22d4b276f41c445068624d20/census/README.md#L560
    as_of: "2026-12-02"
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

Many journals ask a paper to say who did what with the {roles} CRediT roles. Most papers write it as prose, such as "designed the study", and reading the roles out of that prose is the hard part.

Some publishers tag each author's roles in the article's machine-readable markup and also print the statement. Those papers are free training pairs: the prose and the answer side by side. I fine-tuned the model on them. The tags are sometimes wrong, though. On a later set of {statements} statements, labelled by a vote of language models, the model scored {vote_model} and my parser {vote_rules}, so on that set the model and the parser are about equal. The app now uses the model to read a statement you paste in.

The census behind it reads every open-access article in Europe PMC, a mostly biomedical archive, {gigabytes} GB of article text, and shows what is usual in your field. The grid itself is the simple part: tick each author's roles and it writes the statement, and co-authors can check their own row through a link. It was inspired by an existing Python tool, CRediT Generator.
