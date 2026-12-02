---
title: bikespot
description: "Remembers where you parked your bike, the way a station bike park labels it (lane, rack level, rack number), with an optional photo and GPS position. It installs from the browser, works offline, keeps everything on your device, and speaks {languages} languages."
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

You park your bike in a big station garage, and hours later you cannot find it. I built Bikespot to save the spot in the words the garage itself uses: lane, side, rack level, floor and rack number.

These garages are often underground with no signal, so it works offline and keeps everything on the phone, photos included. It speaks several languages, and each one words a spot as a whole phrase.
