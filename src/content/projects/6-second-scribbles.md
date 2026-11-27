---
title: 6-second-scribbles
description: "A drawing and guessing game you play live with friends in the browser, built with Svelte 5 and FastAPI. In a load test, one server container with one CPU kept about {rooms} rooms of {players} players going, with {share} of messages arriving within {latency} ms."
repo: https://github.com/simonvanlierde/6-second-scribbles
language: python
first_release: "2026-06-27"
demo: https://6ss.duinlab.nl
artefact: multiplayer game
tags:
  - Svelte 5
  - FastAPI
  - WebSockets
links:
  - label: Load test
    url: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
category: personal
tooling:
  - jsonvet
order: 1
figures:
  rooms:
    value: "200"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
    as_of: "2026-11-27"
  players:
    value: "6"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
    as_of: "2026-11-27"
  share:
    value: "95%"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
    as_of: "2026-11-27"
  latency:
    value: "250"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
    as_of: "2026-11-27"
serves:
  - public
stack:
  - FastAPI
  - SQLAlchemy
  - PostgreSQL
  - Redis
  - Svelte
  - Lingui
  - Vite
  - Tailwind CSS
---

This is a drawing game for a group, inspired by Six Second Scribbles by Hazel Reynolds and a solo web version by Oliver Culley de Lange.

Sending the pen strokes took the most work. At first the browser sent a message for every frame, and with 60 rooms playing, the slowest one in twenty took 674 ms or more to arrive. I changed it to send every 50 ms, bundle the strokes per room and pack the points as plain integers. In short tests, the point where it starts to struggle moved from about 80 rooms to about 200.
