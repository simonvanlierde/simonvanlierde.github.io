---
title: cv-ie-taxonomy
line: "What computer vision can read from used products"
description: "Reading a product's label with computer vision scores {repair} on repair photos but {recycler} at the recycler. My upcoming review paper rates what cameras can tell about used products, and on field photos no task reaches the top rating. This interactive page shows it on a desk fan that comes apart as you scroll."
repo: https://github.com/simonvanlierde/cv-ie-taxonomy
language: typescript
demo: https://simonvanlierde.com/cv-ie-taxonomy/
artefact: interactive visual
tags:
  - React
  - TypeScript
  - SVG
  - computer vision
featured: true
order: 4
figures:
  repair:
    value: "95.7%"
    source: https://doi.org/10.1111/jiec.13279
    as_of: "2026-10-28"
  recycler:
    value: "39.7%"
    source: https://doi.org/10.1111/jiec.13279
    as_of: "2026-10-28"
layer: data
threads:
  - circular-data-economy
  - open-and-reproducible-ml
serves:
  - researchers
could_serve:
  - builders
stage: collect
kind: check-or-standard
stack:
  - React
  - Vite
  - Transformers.js
  - ONNX Runtime
  - Tesseract.js
---
