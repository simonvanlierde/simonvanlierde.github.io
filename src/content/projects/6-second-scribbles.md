---
title: 6-second-scribbles
description: "I built a drawing and guessing game you play live with friends in the browser. In a test with simulated players, one server limited to a single processor core kept about {rooms} rooms of {players} players going, with {share} of messages arriving within {latency} ms."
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
story_figures:
  old_rooms:
    value: "60"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/2829139e8f34ce0808efefe66a476d9f36dc90b3/docs/capacity.md#L41
    as_of: "2026-11-11"
  tail:
    value: "twenty"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/2829139e8f34ce0808efefe66a476d9f36dc90b3/docs/capacity.md#L12
    as_of: "2026-11-11"
  old_p95:
    value: "674"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/2829139e8f34ce0808efefe66a476d9f36dc90b3/docs/capacity.md#L41
    as_of: "2026-11-11"
  send_ms:
    value: "50"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/2829139e8f34ce0808efefe66a476d9f36dc90b3/docs/capacity.md#L43
    as_of: "2026-11-11"
  before_rooms:
    value: "80"
    source: https://github.com/simonvanlierde/6-second-scribbles/blob/2829139e8f34ce0808efefe66a476d9f36dc90b3/docs/capacity.md#L43
    as_of: "2026-11-11"
---

Everyone races through their own list of prompts at the same time, and the server passes each pen stroke on to the other players in the room. Sending those strokes took the most work.

At first the browser sent a message for every screen frame. With {old_rooms} rooms playing, one message in {tail} took {old_p95} ms or more to arrive. I changed it to send every {send_ms} ms, had the server bundle each room's strokes, packed the points as plain whole numbers and turned off compression. In early October a version still held only about {before_rooms} rooms, and these changes brought it to the number on the card.

The game is inspired by the board game Six Second Scribbles by Hazel Reynolds and a solo web version by Oliver Culley de Lange.
