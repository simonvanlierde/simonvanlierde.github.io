---
title: brightway-benchmarks
line: "Times Brightway's calculations so slowdowns show up"
description: "I built a suite that times every release of Brightway, open-source software for life-cycle assessment (LCA), and checks each score against an independent calculation. It caught bw2calc 3.0.0, Brightway's calculation library, making one kind of calculation about {reported} times slower when the optional PyPardiso solver is missing. I reported it, and the maintainer's fix shipped in 3.1.0."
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
  reported:
    value: "5"
    source: https://github.com/brightway-lca/brightway2-calc/issues/176
    as_of: "2026-10-18"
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
  - id: brightway-lca/brightway2-calc
    pr: 186
    proof: "https://github.com/simonvanlierde/brightway-benchmarks/blob/e095cbf0ee7900de7dd472fc3dac1512ea36a8f1/docs/findings.md#L95"
  - id: brightway-lca/bw_timex
    pr: 244
    proof: "https://github.com/brightway-lca/bw_timex/pull/244"
  - id: oie-mines-paristech/lca_algebraic
    pr: 109
    proof: "https://github.com/oie-mines-paristech/lca_algebraic/pull/109"
story_figures:
  slowdown:
    value: "12"
    source: https://github.com/simonvanlierde/brightway-benchmarks/blob/e095cbf0ee7900de7dd472fc3dac1512ea36a8f1/docs/findings.md#L142
    as_of: "2026-11-30"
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

The standard LCA database, ecoinvent, may be used in studies but not shared. So the suite runs on synthetic databases with ecoinvent's size and sparsity, generated from a seed so that every machine gets the same matrices. Solving one takes about {synthetic_ratio} times as long as solving the real ecoinvent, so real times are shorter.

Every release runs on the same fixed dependencies, so a jump in the timings is that release's own change. That is how the slowdown in version 3.0.0 showed up. On a later version of the test database it reached {slowdown} times with UMFPACK, and about {superlu_slowdown} times with SuperLU, the solver that comes with SciPy. I sent the numbers to the maintainer, Chris Mutel, and he merged his fix the same day.

If you use bw2calc 3.0.0 without PyPardiso, upgrade to 3.1.0. The solver you install matters too: one score takes {superlu_seconds} seconds with SuperLU and {umfpack_seconds} seconds with UMFPACK, another solver, built on OpenBLAS, a tuned maths library.
