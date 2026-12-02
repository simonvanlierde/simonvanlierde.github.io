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
story_figures:
  trees:
    value: "50"
    source: https://github.com/simonvanlierde/roadmap-sh-file-integrity-checker/blob/fde91ffe9472dac4c104958a81e796ac8961c12f/README.md#L108
    as_of: "2026-10-21"
  files:
    value: "500"
    source: https://github.com/simonvanlierde/roadmap-sh-file-integrity-checker/blob/b8807ece1a57a67e61f2f77e30d0e22e2b567a70/BENCHMARKS.md#L14
    as_of: "2026-10-20"
  bash_ms:
    value: "112"
    source: https://github.com/simonvanlierde/roadmap-sh-file-integrity-checker/blob/b8807ece1a57a67e61f2f77e30d0e22e2b567a70/BENCHMARKS.md#L18
    as_of: "2026-10-20"
  python_ms:
    value: "46"
    source: https://github.com/simonvanlierde/roadmap-sh-file-integrity-checker/blob/b8807ece1a57a67e61f2f77e30d0e22e2b567a70/BENCHMARKS.md#L19
    as_of: "2026-10-20"
  rust_ms:
    value: "8.7"
    source: https://github.com/simonvanlierde/roadmap-sh-file-integrity-checker/blob/b8807ece1a57a67e61f2f77e30d0e22e2b567a70/BENCHMARKS.md#L20
    as_of: "2026-10-20"
---

roadmap.sh has an exercise: build a tool that tells you whether a file has been changed. I used it to explore languages, so I wrote it in bash, Python and Rust.

They share one store format and print the same messages, and a script compares them on {trees} random folder trees. On {files} small files, setting up takes {bash_ms} ms in bash, {python_ms} ms in Python and {rust_ms} ms in Rust on an Apple M1.

Later I found that an old signed store, put back together with an old file, passed as unmodified. Version 0.2.0 closed that hole.
