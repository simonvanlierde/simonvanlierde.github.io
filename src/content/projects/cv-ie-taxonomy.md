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

My review paper asks how far computer vision has come in reading discarded products: what a thing is, what is in it, what it is made of. This page shows the answer on a desk fan.

As you scroll, the fan comes apart, from product to component to material. Each label opens one of the twelve cells of the paper's taxonomy. In one cell, reading the model number off a washing-machine label works on 95.7% of photos at a repair shop, 90.8% at reuse and 39.7% at the recycler (Sterkens et al., 2023).

The read-outs on the fan itself are mock values. The paper is in preparation.
