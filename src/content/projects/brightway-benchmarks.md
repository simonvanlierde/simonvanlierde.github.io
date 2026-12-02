---
title: brightway-benchmarks
line: "Times Brightway's calculations so slowdowns show up"
description: "This suite caught Brightway's LCA calculator, bw2calc 3.0.0, running its iterative solver about {slowdown} times slower with UMFPACK when the optional PyPardiso solver is missing. I reported it, and the maintainer's fix shipped in 3.1.0. It tracks speed across Brightway releases and checks each score against an independent calculation, on made-up databases shaped like ecoinvent."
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
    as_of: "2026-11-27"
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
    proof: "https://github.com/brightway-lca/bw_timex/pull/244"
  - id: oie-mines-paristech/lca_algebraic
    pr: 109
    proof: "https://github.com/oie-mines-paristech/lca_algebraic/pull/109"
story_figures:
  superlu_slowdown:
    value: "25"
    source: https://github.com/simonvanlierde/brightway-benchmarks/blob/6126e66d1333ae243a3aac6fc18f3653e2efa54d/docs/findings.md#L142
    as_of: "2026-11-28"
  superlu_seconds:
    value: "4.98"
    source: https://github.com/simonvanlierde/brightway-benchmarks/blob/6126e66d1333ae243a3aac6fc18f3653e2efa54d/docs/findings.md#L27
    as_of: "2026-11-28"
  umfpack_seconds:
    value: "1.03"
    source: https://github.com/simonvanlierde/brightway-benchmarks/blob/6126e66d1333ae243a3aac6fc18f3653e2efa54d/docs/findings.md#L30
    as_of: "2026-11-28"
  synthetic_ratio:
    value: "one and a half"
    source: https://github.com/simonvanlierde/brightway-benchmarks/blob/6126e66d1333ae243a3aac6fc18f3653e2efa54d/docs/findings.md#L9
    as_of: "2026-11-28"
---

How fast is Brightway, and does it still give the right answer? Brightway is an open-source library for life-cycle assessment, and I built a suite that times each release and checks every score against an independent calculation.

The suite showed that version 3.0.0 of Brightway's calculation library had made one kind of repeated calculation slower with the UMFPACK solver and about {superlu_slowdown} times slower with SuperLU. I reported it. The issue was closed the same day, and Chris Mutel's fix is in 3.1.0.

The choice of solver matters too. On a made-up database the size of ecoinvent, one score takes {superlu_seconds} seconds with SuperLU and {umfpack_seconds} with UMFPACK on OpenBLAS. That database takes about {synthetic_ratio} times as long to solve as the real ecoinvent.
