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
---

The taxonomy site, the AI4IE list and my thesis pipeline all take numbers from other people's files. In each of them I had no record of which download a number came from.

sourceledger keeps that record. You list each source and its reuse terms in one file. It notes the address, date and fingerprint of every download, and stamps each output row with the download it came from. In the worked example a publisher changes one CO2 value from 419.31 to 419.32, and the check says the output needs rebuilding.

I once gave it a cleverer fetcher. The code grew from about 1,900 lines to about 3,000, so I took it out and kept the plain one.
