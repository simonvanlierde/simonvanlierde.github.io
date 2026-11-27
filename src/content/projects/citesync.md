---
title: citesync
line: "Keeps citation and metadata files in step"
description: "Generate CITATION.cff, codemeta.json and .zenodo.json from a citation file or package metadata in the browser playground. The CLI and pre-commit hook keep them in sync using CodeMeta's crosswalks, as exported by codemeta-drift."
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
---

Every project of mine has the same few files that say how to cite it, and they kept drifting apart. I was fixing them by hand in one repo after another, so I built a little tool to do it.

You name one file as the truth. citesync compares eleven fields, such as title, version and authors, across the others and rewrites the ones that disagree. I tried it on five public repos I work on. In jsonvet it found one file saying `lint` where another said `linter`. It is still marked experimental.
