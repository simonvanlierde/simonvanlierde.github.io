---
title: citesync
line: "Keeps citation and metadata files in step"
description: "I built citesync to keep the files that tell people how to cite a piece of software in step: CITATION.cff, codemeta.json and .zenodo.json. It checks them against the file you pick as the source and rewrites the fields that disagree. On my own projects it caught a title that was longer in one file than in another."
repo: https://github.com/simonvanlierde/citesync
language: python
first_release: "2026-10-29"
demo: https://simonvanlierde.com/citesync/
artefact: citation metadata
tags:
  - Python
  - PyPI
  - CodeMeta
  - CITATION.cff
tooling:
  - project-templates
order: 9
serves:
  - builders
could_serve:
  - researchers
stage: describe-and-link
kind: tool
reads:
  - id: codemeta-drift
    proof: "https://github.com/simonvanlierde/citesync/blob/ba91852652f14682078fc0d93d7123ad5131d289/GOVERNANCE.md#L21"
story_figures:
  fields:
    value: "eleven"
    source: https://github.com/simonvanlierde/citesync/blob/c639a81428a074976e3361bd7ba8cdfd9651fab0/docs/rules.md#L7
    as_of: "2026-12-02"
  repos:
    value: "five"
    source: https://github.com/simonvanlierde/citesync/blob/c639a81428a074976e3361bd7ba8cdfd9651fab0/docs/tested-repositories.md#L3
    as_of: "2026-12-02"
---

Every project of mine has the same few citation files, and they kept drifting apart. I was fixing them by hand in one repository after another.

With citesync you name one file as the source, and it compares {fields} fields across the others, such as title, version and authors. It runs from the command line, as a git hook (a check that runs before each commit) or in a browser playground. To know which field in one format matches which in another, it uses CodeMeta's crosswalks, the tables that translate between metadata formats, as my codemeta-drift exports them. It is still experimental, so its options can change.

Its tests run on snapshots from {repos} of my public repositories. In jsonvet, my JSON linter, the Rust package file said `lint` where CITATION.cff said `linter`.
