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
serves:
  - builders
---

roadmap.sh has an exercise: build a tool that tells you whether a file has been changed. I used it to explore three languages, so I wrote it in bash, Python and Rust.

All three share one store format and print the same messages, and a script compares them on 50 random folder trees. On 500 small files, setting up takes 112 ms in bash, 46 ms in Python and 8.7 ms in Rust on an Apple M1.

Later I found that an old signed store, put back together with an old file, passed as unmodified. Version 0.2.0 closed that hole.
