---
title: scattergories
description: "I made an unofficial table companion for Scattergories, the party game: it rolls the letter, draws the categories and runs the timer. It speaks {languages} languages, and in each one it rolls letters from that language's own alphabet, the common ones more often."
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
    source: https://github.com/simonvanlierde/scattergories/blob/aea0333026c67c6da8b3045c3748903947ead354/README.md#L25
    as_of: "2026-11-30"
serves:
  - public
stack:
  - React
  - Vite
  - Lingui
story_figures:
  x_share:
    value: "0.24%"
    source: https://github.com/simonvanlierde/scattergories/blob/aea0333026c67c6da8b3045c3748903947ead354/src/i18n/__generated__/letterWeights.json#L80
    as_of: "2026-11-30"
---

I made this to play at the table with one phone flat in the middle. Everyone still writes on paper. If you play with the cards from the box, you can fold the categories away and use it only for the letter and the timer.

To weight the letters, I counted how many words start with each letter in Wikipedia articles in each language. Each distinct word counts once, so a common word such as "the" does not push up its letter. A hard letter still comes up now and then: in English, X gets about {x_share} of the rolls.

It needs no account or server, and once it has loaded it works offline.
