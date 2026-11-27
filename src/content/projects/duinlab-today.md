---
title: duinlab-today
description: "A daily page for The Hague: the day's picture, a few sourced facts, the weather, a quiz and a list of daily web games, under a sky that follows the sun's position. Checkmarks and streaks stay in your browser, and the server keeps nothing beyond Cloudflare's request logs."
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

I made this page to replace a scattered bookmarks folder and a dozen open tabs. It brings together pictures, sourced facts, the weather in The Hague, a short quiz and the day's web games, from more than ten sources.

A small program rebuilds the day every hour and keeps one copy per day, so the quiz and pictures stay the same when you reload. The page reads in full without JavaScript, and your streaks stay in your browser. One settings file moves it to another city.
