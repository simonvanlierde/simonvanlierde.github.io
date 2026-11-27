---
title: ramascene-explorer
line: "Follow a footprint across regions in the browser"
description: "Pick a country and see where in the world its consumption causes greenhouse-gas emissions, jobs and metal-ore extraction, and how {runs} RaMa-Scene scenarios would have changed that in EXIOBASE's {base_year} economy. The page runs without a server and fetches about {first_load} MB to start. Brightway, pymrio and numpy give the same footprint for a test product."
repo: https://github.com/simonvanlierde/ramascene-explorer
language: javascript
first_release: "2026-10-14"
demo: https://simonvanlierde.com/ramascene-explorer/
artefact: interactive map
tags:
  - Svelte
  - D3
  - Parquet
  - EXIOBASE
links:
  - label: Brightway check
    url: https://github.com/simonvanlierde/ramascene-explorer/blob/main/brightway-check/README.md
tooling:
  - jsonvet
  - citesync
featured: true
image_focus: { x: 0.52, y: 0.46, zoom: 2.5 }
order: 2
figures:
  runs:
    value: "155"
    source: https://github.com/simonvanlierde/ramascene-explorer/blob/main/docs/precompute.md#the-shipped-run
    as_of: "2026-11-19"
  base_year:
    value: "2011"
    source: https://github.com/simonvanlierde/ramascene-explorer
    as_of: "2026-11-27"
  first_load:
    value: "1.10"
    source: https://github.com/simonvanlierde/ramascene-explorer/blob/main/docs/architecture.md#first-load-size
    as_of: "2026-11-19"
serves:
  - researchers
could_serve:
  - public
  - policy
extracts:
  - reservoir: economy
    stock: 49
    unit: regions
    source: https://github.com/simonvanlierde/ramascene-explorer/blob/main/data/regions.json
    as_of: "2026-10-13"
stage: analyse-at-scale
kind: tool
stack:
  - Svelte
  - Vite
  - D3
  - hyparquet
  - Django
  - NumPy
  - SciPy
  - faer
reads:
  - id: exiobase-3-3-sm
    proof: "https://github.com/simonvanlierde/ramascene-explorer/blob/c436b028a0a4b3e56433c85a85ce85b751aa83ac/README.md#L36"
checked_against:
  - id: IndEcol/pymrio
    proof: "https://github.com/simonvanlierde/ramascene-explorer/blob/c436b028a0a4b3e56433c85a85ce85b751aa83ac/brightway-check/pyproject.toml#L15"
  - id: brightway-lca/brightway2-calc
    proof: "https://github.com/simonvanlierde/ramascene-explorer/blob/c436b028a0a4b3e56433c85a85ce85b751aa83ac/brightway-check/pyproject.toml#L12"
  - id: brightway-lca/brightway2-data
    proof: "https://github.com/simonvanlierde/ramascene-explorer/blob/c436b028a0a4b3e56433c85a85ce85b751aa83ac/brightway-check/pyproject.toml#L13"
  - id: brightway-lca/brightway2-io
    proof: "https://github.com/simonvanlierde/ramascene-explorer/blob/c436b028a0a4b3e56433c85a85ce85b751aa83ac/brightway-check/pyproject.toml#L14"
---

RaMa-Scene is a web tool from CML, Leiden University's environmental institute, for exploring EXIOBASE, a database of the world economy and its emissions. Its maintainer is rebuilding it, and I wanted to play around with a modern front end at the same time, one that could plug into the new version once it's ready.

The original needs a server, and every scenario is a job that server has to compute. The explorer has no server. The page and a 52 MB results file sit on Cloudflare's network, the page reads only the parts it needs, and a scenario you make up yourself is computed in your own browser.

You can also ask it in plain words, such as "Car factories in Europe use a fifth less steel. What happens?" A small language model I fine-tuned turns the question into a scenario, and the browser runs it, so every number comes from the calculation. On 60 reworded questions it picked the right scenario for 53, about as many as models thirty times its size. It is still poor at telling when a question is off topic, and it runs on your own machine for now.

Along the way I sped up the original too. A scenario only changes a small block of the matrix, so you can update the answer you already have and skip redoing the whole calculation. That trick comes from a 2020 paper by the tool's own authors. A scenario went from 29.8 seconds to 0.28. I sent it upstream as three pull requests. They weren't merged. The maintainer wrote the same update into his rebuild.
