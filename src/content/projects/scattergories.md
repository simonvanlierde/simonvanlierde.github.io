---
title: scattergories
description: "An unofficial table companion for the Scattergories party game. It draws each letter from the language's own alphabet, in {languages} languages, and a letter that starts more words in that language's Wikipedia comes up more often. It also picks the categories and runs the timer."
repo: https://github.com/simonvanlierde/scattergories
language: typescript
first_release: "2026-07-06"
demo: https://scattergories.duinlab.nl
artefact: web app
tags:
  - React
  - Lingui
  - PWA
category: personal
tooling:
  - project-templates
  - jsonvet
order: 5
figures:
  languages:
    value: "nine"
    source: https://github.com/simonvanlierde/scattergories/blob/main/src/i18n/locales/registry.json
    as_of: "2026-11-27"
serves:
  - public
stack:
  - React
  - Vite
  - Lingui
---

Scattergories needs a letter, a list of categories and a timer. I made this app to do those three at the table, with one phone flat in the middle. Everyone still writes on paper.

Letters come from each language's own alphabet, and a letter that starts more words in that language's Wikipedia comes up more often. It has nine languages and needs no account or server.
