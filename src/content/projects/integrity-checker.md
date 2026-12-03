---
title: roadmap-sh-file-integrity-checker
description: "roadmap.sh, a site of practice projects for developers, has an exercise to build a tool that tells you whether files have changed. My answer is written three times: in bash, Python and Rust, and a test checks that they agree on random files. Version 0.2.0 refuses an old, validly signed baseline that someone puts back to hide a change."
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

The tool records a fingerprint of every file under a folder in a baseline file, which the code calls the store. Later it reports each file as unmodified, modified, missing or untracked. A secret key can sign the store, so an attacker can't quietly rewrite it.

Then I found a hole: an old signed store, put back together with an old file, passed as unmodified. Version 0.2.0 closed it by keeping the latest signature beside the key. The threat model, a written list of the attacks it stops and the ones it doesn't, says where signing still falls short.

The exercise was also a way to compare the languages. On {files} small files, the first scan takes {bash_ms} ms in bash, {python_ms} ms in Python and {rust_ms} ms in Rust on an Apple M1. They share one store format, so you can swap one for another, and a script compares them on {trees} random folder trees.
