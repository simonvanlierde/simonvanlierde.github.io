---
title: brightway-benchmarks
line: "Times Brightway's calculations so slowdowns show up"
description: "This suite caught Brightway's LCA calculator, bw2calc 3.0.0, running its iterative solver about {slowdown} times slower when the optional PyPardiso solver is missing. I reported it, and the maintainer's fix shipped in 3.1.0. It tracks speed across Brightway releases and checks each score against an independent calculation, on made-up databases shaped like ecoinvent."
repo: https://github.com/simonvanlierde/brightway-benchmarks
language: python
first_release: "2026-10-28"
demo: https://simonvanlierde.com/brightway-benchmarks/
artefact: benchmark suite
tags:
  - Python
  - Brightway
  - LCA
  - asv
  - Docker
links:
  - label: Zenodo record
    url: https://doi.org/10.5281/zenodo.23727602
  - label: bw2calc issue 176
    url: https://github.com/brightway-lca/brightway2-calc/issues/176
  - label: bw2calc fix, pull request 180
    url: https://github.com/brightway-lca/brightway2-calc/pull/180
  - label: bw2calc 3.1.0 changelog
    url: https://github.com/brightway-lca/brightway2-calc/blob/3.1.0/CHANGES.md
tooling:
  - project-templates
featured: true
order: 1
figures:
  slowdown:
    value: "12"
    source: https://github.com/simonvanlierde/brightway-benchmarks/blob/main/docs/findings.md#bw2calc-300-slowed-iterativelca-without-pypardiso-and-310-fixed-it
    as_of: "2026-11-19"
layer: software
threads:
  - footprints-and-flows
  - built-to-scale-and-last
serves:
  - builders
  - researchers
stage: model-and-assess
kind: performance
stack:
  - NumPy
  - SciPy
  - Astro
  - Svelte
  - Observable Plot
benchmarks:
  - id: brightway-lca/brightway2-calc
    proof: "https://github.com/simonvanlierde/brightway-benchmarks/blob/25bb4fffbe363a896a764e1fb9d41188b23ab800/asv/bw2calc.json#L5"
  - id: brightway-lca/brightway2-data
    proof: "https://github.com/simonvanlierde/brightway-benchmarks/blob/25bb4fffbe363a896a764e1fb9d41188b23ab800/asv/bw2data.json#L5"
  - id: brightway-lca/bw_timex
    proof: "https://github.com/simonvanlierde/brightway-benchmarks/blob/25bb4fffbe363a896a764e1fb9d41188b23ab800/asv/bw_timex.json#L5"
  - id: brightway-lca/bw_processing
    proof: "https://github.com/simonvanlierde/brightway-benchmarks/blob/25bb4fffbe363a896a764e1fb9d41188b23ab800/asv/bw_processing.json#L5"
  - id: brightway-lca/matrix_utils
    proof: "https://github.com/simonvanlierde/brightway-benchmarks/blob/25bb4fffbe363a896a764e1fb9d41188b23ab800/asv/matrix_utils.json#L5"
  - id: brightway-lca/bw_graph_tools
    proof: "https://github.com/simonvanlierde/brightway-benchmarks/blob/25bb4fffbe363a896a764e1fb9d41188b23ab800/asv/bw_graph_tools.json#L5"
contributed_to:
  - id: brightway-lca/bw_timex
    pr: 244
    proof: "author's statement, 2026-11-19"
  - id: oie-mines-paristech/lca_algebraic
    pr: 109
    proof: "https://github.com/oie-mines-paristech/lca_algebraic/pull/109"
---
