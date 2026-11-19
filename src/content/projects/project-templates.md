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
layer: software
threads:
  - built-to-scale-and-last
serves:
  - builders
could_serve:
  - researchers
stage: infrastructure
kind: tool
stack:
  - Copier
---
