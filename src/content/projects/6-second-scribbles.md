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
    as_of: "2026-10-21"
  players:
    value: "6"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
    as_of: "2026-10-21"
  share:
    value: "95%"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
    as_of: "2026-10-21"
  latency:
    value: "250"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/main/docs/capacity.md
    as_of: "2026-10-21"
layer: tools-and-apps
threads:
  - tools-that-respect-people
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
