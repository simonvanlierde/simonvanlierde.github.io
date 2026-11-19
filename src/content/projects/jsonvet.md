---
title: jsonvet
line: "A JSON and schema linter, rewritten for speed"
description: "jsonvet began as my Rust rewrite of check-json5, Ben Mares's Python tool that checks JSON files for errors, and has grown well past it. It checks a large JSON5 file {speedup} times faster, and at release it agreed with the Python version in all {runs} side-by-side runs. It reads {dialects} JSON dialects and is on PyPI and crates.io."
repo: https://github.com/simonvanlierde/jsonvet
language: rust
first_release: "2026-07-06"
demo: https://simonvanlierde.com/jsonvet/
artefact: JSON linter
tags:
  - Rust
  - pre-commit
  - PyPI
  - fuzzing
links:
  - label: Speed figures
    url: https://github.com/simonvanlierde/jsonvet/blob/main/docs/design.md#speed
tooling:
  - citesync
featured: true
image_focus: { x: 0.47, y: 0.61, zoom: 2.4 }
order: 3
figures:
  dialects:
    value: "six"
    source: https://github.com/simonvanlierde/jsonvet#jsonvet
    as_of: "2026-10-28"
  runs:
    value: "40,228"
    source: https://github.com/simonvanlierde/jsonvet/pull/34
    as_of: "2026-10-13"
  speedup:
    value: "1,965"
    source: https://github.com/simonvanlierde/jsonvet/blob/main/docs/design.md#speed
    as_of: "2026-11-19"
layer: software
threads:
  - built-to-scale-and-last
serves:
  - builders
stage: infrastructure
kind: performance
stack:
  - wasm-bindgen
  - Starlight
---
