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
---

Research software describes itself in several formats, and CodeMeta publishes tables that translate between them. The tables had drifted from the standard. One term was renamed in the standard while the tables kept the old name, so matching rows by number would attach a field to the wrong term.

I wrote a tool that checks them. For the 18 terms citation tools need, it goes through 36 tables, 648 cells in all. Of those, 123 can be used as written. 212 are for a term the format has no field for, 110 are blank although the format has the field, and 82 are wrong, unclear or free text. My fix for the GitHub table was merged upstream.
