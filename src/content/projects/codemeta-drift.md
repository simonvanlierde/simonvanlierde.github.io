---
title: codemeta-drift
line: "Checks CodeMeta's crosswalks against themselves"
description: "CodeMeta, a standard for describing research software, disagrees with itself. This tool compares its list of fields, its examples and its {crosswalks} mappings to other formats. In the development version, every mapping still listed a field the standard had dropped. I also fixed a wrong mapping, the GitHub name row, in a merged CodeMeta pull request."
repo: https://github.com/simonvanlierde/codemeta-drift
language: python
first_release: "2026-10-29"
demo: https://simonvanlierde.com/codemeta-drift/
artefact: consistency checker
tags:
  - Python
  - CodeMeta
  - FAIR
tooling:
  - project-templates
  - citesync
order: 8
figures:
  crosswalks:
    value: "30"
    source: https://github.com/simonvanlierde/codemeta-drift#how-the-crosswalks-hold-up
    as_of: "2026-11-19"
layer: software
threads:
  - open-and-fair-research-software
serves:
  - builders
fixes:
  - codemeta/codemeta
stage: describe-and-link
kind: check-or-standard
reads:
  - id: codemeta-crosswalks
    proof: "https://github.com/simonvanlierde/codemeta-drift/blob/4476ab9e62f700c72220a2a09e611eeeb5ec6abb/README.md#L9"
contributed_to:
  - id: codemeta/codemeta
    pr: 505
    proof: "https://github.com/simonvanlierde/codemeta-drift/blob/4476ab9e62f700c72220a2a09e611eeeb5ec6abb/CHANGELOG.md#L131"
---
