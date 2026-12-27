---
title: codemeta-drift
line: "Checks CodeMeta's crosswalks against themselves"
description: "CodeMeta, a standard for describing research software, publishes crosswalks: tables that say which field in another format matches each of its terms. I built a tool that checks them. Of the {cells} cells that citation tools need, {usable} work as written."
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
  cells:
    value: "648"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/d14715ebbf04482cfa421e3999b76ed90112dab9/README.md#L38
    as_of: "2026-12-02"
  usable:
    value: "123"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/d14715ebbf04482cfa421e3999b76ed90112dab9/README.md#L41
    as_of: "2026-12-02"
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
  reviewed:
    value: "36"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/d14715ebbf04482cfa421e3999b76ed90112dab9/README.md#L37
    as_of: "2026-12-02"
  terms:
    value: "18"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/d14715ebbf04482cfa421e3999b76ed90112dab9/README.md#L38
    as_of: "2026-12-02"
  wrong:
    value: "82"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/d14715ebbf04482cfa421e3999b76ed90112dab9/README.md#L48
    as_of: "2026-12-02"
  blank:
    value: "110"
    source: https://github.com/simonvanlierde/codemeta-drift/blob/d14715ebbf04482cfa421e3999b76ed90112dab9/README.md#L49
    as_of: "2026-12-02"
---

CodeMeta's crosswalks had drifted from the standard. In the development version, the standard renamed one term, `position` to `maintainer`, while every crosswalk kept the old row. A tool that joined the tables by row number would attach a field to the wrong term.

codemeta-drift matches terms by name instead and reports each mismatch. I reviewed {reviewed} crosswalks, from the Citation File Format to Wikidata, for the {terms} terms citation tools need. {wrong} cells are wrong, unclear or free text, and {blank} are blank although the format has the field.

One wrong cell was GitHub's: CodeMeta's `name` pointed to the repository's full name, owner included. My fix for it was merged into CodeMeta. The tool also exports the reviewed mapping, and my citesync reads it.
