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
    value: "2,098"
    source: https://github.com/simonvanlierde/jsonvet/blob/aca119ff752b933ae52067fb1c0a8278a80888f5/docs/design.md#speed
    as_of: "2026-11-27"
serves:
  - builders
stage: infrastructure
kind: performance
stack:
  - wasm-bindgen
  - Starlight
story_figures:
  parsers:
    value: "three"
    source: https://github.com/simonvanlierde/jsonvet/blob/10a971975afaca08d71ab444ee33a6e488593f13/docs/decisions/0001-one-parser-and-the-1.4-contract.md#options
    as_of: "2026-10-13"
  megabytes:
    value: "1.8"
    source: https://github.com/simonvanlierde/jsonvet/blob/aca119ff752b933ae52067fb1c0a8278a80888f5/docs/design.md#speed
    as_of: "2026-11-27"
  other_cases:
    value: "four"
    source: https://github.com/simonvanlierde/jsonvet/blob/aca119ff752b933ae52067fb1c0a8278a80888f5/docs/design.md#speed
    as_of: "2026-11-27"
  least_speedup:
    value: "6"
    source: https://github.com/simonvanlierde/jsonvet/blob/aca119ff752b933ae52067fb1c0a8278a80888f5/docs/design.md#speed
    as_of: "2026-11-27"
  most_speedup:
    value: "40"
    source: https://github.com/simonvanlierde/jsonvet/blob/aca119ff752b933ae52067fb1c0a8278a80888f5/docs/design.md#speed
    as_of: "2026-11-27"
---

When a JSON file has the same key twice, a linter should point at both places. The {parsers} Rust parsers I tried each turned `{a:1,a:2}` into `{"a": 2}` and lost the first one.

jsonvet began as a fork of check-json5 by Ben Mares, a Python hook. I wrote one scanner in Rust that reads several flavours of JSON and keeps the line and column of everything it reads. At version 2.0 I ran old and new side by side, and they agreed every time.

With positions for everything, more became possible. It now formats every flavour it reads and leaves your comments where they are. It checks a file against a JSON Schema and points at the line of each wrong value. It repairs what has a safe fix. You can run it as a git hook, a GitHub Action, a command or a Rust library, and there is a playground that checks the text you paste without sending it anywhere.

Beyond that {megabytes} MB JSON5 file, jsonvet is {least_speedup} to {most_speedup} times faster than check-json5 on the {other_cases} other test cases. The tests run on Linux, macOS and Windows, with fuzzing and mutation testing.
