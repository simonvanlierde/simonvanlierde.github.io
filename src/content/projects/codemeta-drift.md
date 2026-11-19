---
title: codemeta-drift
description: "CodeMeta, a standard for describing research software, disagrees with itself. This tool compares its list of fields, its examples and its {crosswalks} mappings to other formats. In the development version, every one of the {crosswalks} mappings still listed a field the standard had dropped, which I raised with the maintainers."
repo: https://github.com/simonvanlierde/codemeta-drift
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
    value: "46"
    source: https://github.com/simonvanlierde/codemeta-drift#what-it-found-in-codemeta-2026-10-13
    as_of: "2026-10-13"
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
