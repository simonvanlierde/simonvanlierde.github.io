---
title: jsonvet
line: "A JSON and schema linter, rewritten for speed"
description: "I built jsonvet to find errors and repeated keys in JSON files and point at their exact line and column. It began as my fork of check-json5, Ben Mares's Python tool, and I rewrote it in Rust. On most of its benchmarks it runs {least_speedup} to {most_speedup} times faster than check-json5, and {speedup} times faster in the best case, a {megabytes} MB JSON5 file (JSON5 is a looser JSON that allows comments)."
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
  least_speedup:
    value: "6"
    source: https://github.com/simonvanlierde/jsonvet/blob/8e51e01b24129b5005234175a4fd0814638a6b19/docs/design.md#L64
    as_of: "2026-11-30"
  most_speedup:
    value: "42"
    source: https://github.com/simonvanlierde/jsonvet/blob/8e51e01b24129b5005234175a4fd0814638a6b19/docs/design.md#L65
    as_of: "2026-11-30"
  speedup:
    value: "2,149"
    source: https://github.com/simonvanlierde/jsonvet/blob/8e51e01b24129b5005234175a4fd0814638a6b19/docs/design.md#L67
    as_of: "2026-11-30"
  megabytes:
    value: "1.8"
    source: https://github.com/simonvanlierde/jsonvet/blob/8e51e01b24129b5005234175a4fd0814638a6b19/docs/design.md#L67
    as_of: "2026-11-30"
serves:
  - builders
stage: infrastructure
kind: performance
stack:
  - wasm-bindgen
  - Starlight
story_figures:
  runs:
    value: "40,228"
    source: https://github.com/simonvanlierde/jsonvet/blob/8e51e01b24129b5005234175a4fd0814638a6b19/docs/decisions/0001-one-parser-and-the-1.4-contract.md#L29
    as_of: "2026-10-13"
---

When a JSON file repeats a key, a linter should point at both places. Every Rust parser I tried turned `{a:1,a:2}` into `{"a": 2}` and kept only the last value, so none of them could report it.

So I wrote one scanner that reads every JSON dialect jsonvet supports and keeps the line and column of everything it reads. At version 2.0 it replaced the Python tool in place. I ran old and new side by side on the same files, {runs} times, and they gave the same verdict every time.

With a position for everything, more became possible. jsonvet formats files and leaves your comments where they are. It checks a file against a JSON Schema and points at the line of each wrong value, and it repairs what has a safe fix. You can run it as a git hook (a check that runs before each commit), a GitHub Action, a command or a Rust library. A playground checks the text you paste without sending it anywhere.

The tests run on Linux, macOS and Windows. Fuzzing feeds the parser random input to look for crashes, and mutation testing breaks the code on purpose to see whether a test notices.
