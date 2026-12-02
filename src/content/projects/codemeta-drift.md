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
    value: "36"
    source: https://github.com/simonvanlierde/codemeta-drift#what-it-found
    as_of: "2026-11-26"
serves:
  - builders
stage: describe-and-link
kind: check-or-standard
reads:
  - id: codemeta-crosswalks
    proof: "https://github.com/simonvanlierde/codemeta-drift/blob/4476ab9e62f700c72220a2a09e611eeeb5ec6abb/README.md#L9"
contributed_to:
  - id: codemeta/codemeta
    pr: 505
    proof: "https://github.com/simonvanlierde/codemeta-drift/blob/4476ab9e62f700c72220a2a09e611eeeb5ec6abb/CHANGELOG.md#L131"
story_figures:
  terms:
    value: "18"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/faa6b1e3538490cec163733e82edfebe95ebab86/README.md#L38
    as_of: "2026-12-01"
  cells:
    value: "648"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/faa6b1e3538490cec163733e82edfebe95ebab86/README.md#L38
    as_of: "2026-12-01"
  usable:
    value: "123"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/faa6b1e3538490cec163733e82edfebe95ebab86/README.md#L41
    as_of: "2026-12-01"
  no_field:
    value: "212"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/faa6b1e3538490cec163733e82edfebe95ebab86/README.md#L50
    as_of: "2026-12-01"
  blank:
    value: "110"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/faa6b1e3538490cec163733e82edfebe95ebab86/README.md#L49
    as_of: "2026-12-01"
  wrong:
    value: "82"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/faa6b1e3538490cec163733e82edfebe95ebab86/README.md#L48
    as_of: "2026-12-01"
---

Research software describes itself in several formats, and CodeMeta publishes tables that translate between them. The tables had drifted from the standard. One term was renamed in the standard while the tables kept the old name, so matching rows by number would attach a field to the wrong term.

I wrote a tool that checks them. For the {terms} terms citation tools need, it goes through the tables, {cells} cells in all. Of those, {usable} can be used as written. {no_field} are for a term the format has no field for, {blank} are blank although the format has the field, and {wrong} are wrong, unclear or free text. My fix for the GitHub table was merged upstream.
