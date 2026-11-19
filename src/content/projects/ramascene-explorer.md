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
    as_of: "2026-10-14"
  first_load:
    value: "1.10"
    source: https://github.com/simonvanlierde/ramascene-explorer/blob/main/docs/architecture.md#first-load-size
    as_of: "2026-11-19"
layer: tools-and-apps
threads:
  - footprints-and-flows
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
