---
title: project-templates
line: "Templates that start a research repo with its checks in place"
description: "I start new projects from this Copier template, a tool that creates a repository from a template and later pulls in the template's fixes. It covers Python, TypeScript, Rust, Go and Docker. Each new repository starts with tests, automated checks on every change (CI), and releases that publish without passwords stored in the repository, and a weekly pull request, a proposed change, brings in template updates."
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
story_figures:
  ci_repos:
    value: "5"
    source: https://github.com/simonvanlierde/project-templates/blob/570b6706b3049f5e4d813b08be89cf01c62b3ac1/docs/cml-golden-path.md#L21
    as_of: "2026-09-27"
  repos:
    value: "19"
    source: https://github.com/simonvanlierde/project-templates/blob/570b6706b3049f5e4d813b08be89cf01c62b3ac1/docs/cml-golden-path.md#L21
    as_of: "2026-09-27"
  gate_repos:
    value: "three"
    source: https://github.com/simonvanlierde/project-templates/blob/570b6706b3049f5e4d813b08be89cf01c62b3ac1/docs/decisions/0008-three-audiences-in-order.md#L28
    as_of: "2026-11-10"
---

In September I counted the repositories of CML, Leiden University's Institute of Environmental Sciences, on GitHub. Only {ci_repos} of its {repos} had automated checks.

For a while the template had no stated reader, so every review argued from a different one. So I set an order: my own repositories first, then CML colleagues, then anyone. Each next group comes in once a condition is met. For CML, that is {gate_repos} of its repositories starting from the template and taking its weekly updates. So far `r9cam` and `cmlops` start from it.
