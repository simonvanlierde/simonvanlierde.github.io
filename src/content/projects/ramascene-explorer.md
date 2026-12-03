---
title: ramascene-explorer
line: "Follow a footprint across regions in the browser"
description: "I built a map where you pick a country and see where in the world its consumption causes greenhouse-gas emissions, jobs and metal-ore extraction. It uses EXIOBASE, a database of the world economy in {base_year}, and runs the {runs} scenarios published with RaMa-Scene in your browser, without a server. An independent check with Brightway and pymrio, two open-source modelling libraries, gives the page's footprint for a test product to within {agreement} parts per billion."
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
  base_year:
    value: "2011"
    source: https://github.com/simonvanlierde/ramascene-explorer/blob/06195d2ef015ef3edfaedc3c92ccebf1b5a0cec5/README.md#L12
    as_of: "2026-12-01"
  runs:
    value: "155"
    source: https://github.com/simonvanlierde/ramascene-explorer/blob/06195d2ef015ef3edfaedc3c92ccebf1b5a0cec5/docs/precompute.md#L41
    as_of: "2026-11-01"
  agreement:
    value: "4.5"
    source: https://github.com/simonvanlierde/ramascene-explorer/blob/06195d2ef015ef3edfaedc3c92ccebf1b5a0cec5/brightway-check/README.md#L16
    as_of: "2026-12-01"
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
story_figures:
  before:
    value: "29.8"
    source: https://github.com/CMLPlatform/ramascene/pull/74
    as_of: "2026-11-04"
  after:
    value: "0.28"
    source: https://github.com/CMLPlatform/ramascene/pull/74
    as_of: "2026-11-04"
---

RaMa-Scene is a web tool from CML, Leiden University's Institute of Environmental Sciences, for exploring EXIOBASE. It needs a server, and every scenario is a job that server has to compute.

The explorer keeps its results in files on Cloudflare's network of servers, reads only the parts of a file it needs, and computes a scenario you make up yourself on your own computer.

You can also ask it in plain words, such as "Car factories in Europe use a fifth less steel. What happens?" A language model turns the question into a scenario, and the page computes it, so every number comes from the calculation. On questions worded in new ways, a small model I fine-tuned for this picks the right scenario about as often as models many times its size. It is still poor at telling when a question is off topic. The Ask panel needs a model server you run yourself, and I have not published the fine-tuned model.

Along the way I sped up the original too. A scenario changes only a small block of the model's table of inputs, so the answer can be updated from the one you already have instead of computed from scratch. The trick comes from a paper by the tool's own authors. One scenario job went from {before} seconds to {after}. I offered it to the original project as pull requests (proposed changes), and they were closed without being merged.
