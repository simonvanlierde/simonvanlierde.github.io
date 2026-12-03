---
title: bikespot
description: "I built an app that remembers where you parked your bike, in the words a station bike garage uses for the spot: lane, rack level and rack number. You add it to your phone from the browser, and it works offline, keeps everything on your phone and speaks {languages} languages."
repo: https://github.com/simonvanlierde/bikespot
language: typescript
first_release: "2026-07-03"
demo: https://bikespot.duinlab.nl
artefact: web app
tags:
  - Preact
  - TypeScript
  - PWA
category: personal
tooling:
  - project-templates
  - jsonvet
order: 4
figures:
  languages:
    value: "seven"
    source: https://github.com/simonvanlierde/bikespot/blob/main/src/lib/i18n.ts
    as_of: "2026-11-27"
serves:
  - public
stack:
  - Preact
  - Vite
---

You park your bike in a big station garage, and hours later you cannot find it. Bikespot saves the spot the way the garage labels it: floor, lane, side, how far from the entrance, rack level and rack number. You can add a photo and a GPS position too.

These garages are often underground with no signal, which is why it has no account and no server.

The translations needed more than swapped words. Dutch changes the word itself for the left side ("linkerkant") or the lower rack ("onderste rek"), and German needs a whole phrase like "nah am Eingang" for near the entrance. So each language writes each part of the spot in its own way.
