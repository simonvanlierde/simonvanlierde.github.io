---
title: scattergories
description: "An unofficial table companion for the Scattergories party game. It draws each letter from the language's own alphabet, weighted by how often that language uses it, in {languages} languages. It also picks the categories and runs the timer."
repo: https://github.com/simonvanlierde/scattergories
demo: https://scattergories.duinlab.nl
artefact: web app
tags:
  - React
  - i18next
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
    as_of: "2026-10-19"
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
