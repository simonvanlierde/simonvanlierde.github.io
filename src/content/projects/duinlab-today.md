---
title: duinlab-today
description: "I built a daily page for The Hague: the day's pictures, a few sourced facts, the weather, a short quiz and a list of daily web games, under a sky that follows the real sun. Your checkmarks and streaks stay in your browser, and the server keeps nothing beyond the request logs of Cloudflare, the host."
repo: https://github.com/simonvanlierde/duinlab-today
language: typescript
first_release: "2026-11-10"
demo: https://today.duinlab.nl
artefact: web app
tags:
  - Astro
  - Svelte
  - Cloudflare Workers
category: personal
order: 6
serves:
  - public
stack:
  - Astro
  - Svelte
  - Cloudflare Workers
---

I made this page to replace a scattered bookmarks folder and a row of open tabs.

A scheduled job rebuilds the day every hour and keeps one shared copy per day. A later run fills in a source that failed and keeps what the day already had, so the quiz and pictures stay the same when you reload. The weather and the sea change during the day, so those come fresh from a short cache.

The page reads in full without JavaScript. Scripts in the browser move the sky with the clock and save your game progress. One settings file moves the page to another city, and the repository has examples for Utrecht and Evanston, Illinois.
