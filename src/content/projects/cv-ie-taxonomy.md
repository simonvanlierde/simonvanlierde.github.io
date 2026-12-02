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
story_figures:
  cells:
    value: "twelve"
    source: https://github.com/simonvanlierde/cv-ie-taxonomy/blob/23923a87a9de534e09ce7183cd123f93f78dc646/src/data/taxonomy.json#L56
    as_of: "2026-11-26"
  reuse:
    value: "90.8%"
    source: https://github.com/simonvanlierde/cv-ie-taxonomy/blob/23923a87a9de534e09ce7183cd123f93f78dc646/src/data/taxonomy.json#L64
    as_of: "2026-11-26"
---

My review paper asks how far computer vision has come in reading discarded products: what a thing is, what is in it, what it is made of. This page shows the answer on a desk fan.

As you scroll, the fan comes apart, from product to component to material. Each label opens one of the {cells} cells of the paper's taxonomy. In one cell, reading the model number off a washing-machine label works on {reuse} of photos at reuse, between the repair shop and the recycler (Sterkens et al., 2023).

The read-outs on the fan itself are mock values. The paper is in preparation.
