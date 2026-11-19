---
title: roadmap-sh-file-integrity-checker
description: "My answer to the roadmap.sh file integrity checker exercise, written three times: in bash, Python and Rust. All three share one signed fingerprint format, and a test checks that they agree on random files. It has a written threat model and refuses an older signed record put back in place."
repo: https://github.com/simonvanlierde/roadmap-sh-file-integrity-checker
language: shell
first_release: "2026-10-20"
artefact: CLI tool
tags:
  - Rust
  - Python
  - bash
links:
  - label: Threat model
    url: https://github.com/simonvanlierde/roadmap-sh-file-integrity-checker/blob/main/docs/threat-model.md
category: personal
order: 2
layer: software
threads:
  - built-to-scale-and-last
serves:
  - builders
---
