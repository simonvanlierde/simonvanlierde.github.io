---
title: sourceledger
line: "Stamps every fetched number with its source and hash"
description: "Publishers sometimes change a data file without saying so, and the results built on it change too. I wrote sourceledger, a Python library that stamps each row of a dataset with the download it came from: its address, its time and its fingerprint (a SHA-256 checksum, which changes if any byte does). When a source has changed since, it tells you which outputs to rebuild."
repo: https://github.com/simonvanlierde/sourceledger
language: python
first_release: "2026-10-18"
demo: https://simonvanlierde.com/sourceledger/
artefact: provenance library
tags:
  - Python
  - PyPI
  - Frictionless
  - reproducible builds
tooling:
  - project-templates
  - citesync
order: 5
serves:
  - builders
could_serve:
  - researchers
stage: describe-and-link
kind: tool
contributed_to:
  - id: SchemaStore/schemastore
    pr: 6522
    proof: "https://github.com/SchemaStore/schemastore/pull/6522"
story_figures:
  old_value:
    value: "419.31"
    source: https://github.com/simonvanlierde/sourceledger/blob/e287a620ba6d8e2abe2d8fd0d4e96a7b0890052b/docs/index.md#L38
    as_of: "2026-12-02"
  new_value:
    value: "419.32"
    source: https://github.com/simonvanlierde/sourceledger/blob/e287a620ba6d8e2abe2d8fd0d4e96a7b0890052b/docs/index.md#L38
    as_of: "2026-12-02"
  lines_before:
    value: "1,900"
    source: https://github.com/simonvanlierde/sourceledger/blob/e287a620ba6d8e2abe2d8fd0d4e96a7b0890052b/docs/decisions/0005-provenance-core.md#L12
    as_of: "2026-11-05"
  lines_after:
    value: "3,000"
    source: https://github.com/simonvanlierde/sourceledger/blob/e287a620ba6d8e2abe2d8fd0d4e96a7b0890052b/docs/decisions/0005-provenance-core.md#L12
    as_of: "2026-11-05"
---

My thesis model and other projects of mine take their numbers from files other people publish. For none of them did I have a record of which download a number came from.

sourceledger keeps that record. You list each source and its reuse terms in one file, and it notes every download. In the worked example a publisher changes one CO₂ value from {old_value} to {new_value}, and the check catches it.

I once gave it a cleverer fetcher, which built download addresses from templates. The code grew from about {lines_before} lines to about {lines_after}, and the project it was meant for kept its own fetcher anyway. So I took it out and kept the plain one.
