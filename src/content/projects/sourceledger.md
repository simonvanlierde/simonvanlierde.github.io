---
title: sourceledger
line: "Stamps every fetched number with its source and hash"
description: "Publishers sometimes revise a data file without saying so, and results built on it change. sourceledger, a Python library, stamps each row of a dataset with the download it came from (URL, time and SHA-256) and flags a source that has changed since. It writes Frictionless Data Packages and is on PyPI with a Zenodo DOI."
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
layer: software
threads:
  - open-and-fair-research-software
serves:
  - builders
could_serve:
  - researchers
fixes:
  - SchemaStore/schemastore
stage: describe-and-link
kind: tool
contributed_to:
  - id: SchemaStore/schemastore
    pr: 6522
    proof: "https://github.com/SchemaStore/schemastore/pull/6522"
---
