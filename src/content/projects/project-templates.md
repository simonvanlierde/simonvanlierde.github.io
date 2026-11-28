---
title: project-templates
line: "Templates that start a research repo with its checks in place"
description: "I start new projects from these Copier templates for Python, TypeScript, Rust, Go and Docker. Each gets tests, CI and releases that need no stored keys, and copier update pulls in later template fixes."
repo: https://github.com/simonvanlierde/project-templates
language: shell
first_release: "2026-07-24"
links:
  - label: Documentation
    url: https://simonvanlierde.com/project-templates/
artefact: project template
tags:
  - Copier
  - GitHub Actions
  - CodeMeta
  - just
tooling:
  - jsonvet
  - sourceledger
  - citesync
order: 7
serves:
  - builders
could_serve:
  - researchers
stage: infrastructure
kind: tool
stack:
  - Copier
---

Every new repo needs the same setup: checks, licence, citation file, release steps. I start mine from this template.

For a while it had no stated reader, and every review argued for a different one. So I set an order: my own repos first, then CML colleagues, then the public. Each group gets in once a condition is met. For CML the condition is three of its repos rendering from the template. Two do so far, r9cam and cmlops.

A count of the CML organisation on 2026-09-27 found automated checks in 5 of 19 repos and a citation file in 1.
