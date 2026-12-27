---
title: cv-ie-taxonomy
line: "What computer vision can read from used products"
description: "I'm writing a review paper on what image software can tell about used products, and no task in it earns the highest rating, Strong. In one study, software read a washing machine's model number in {repair} of photos at a repair shop but only {recycler} at a recycler, counting only photos where the number was visible. This interactive page shows the review on a desk fan that comes apart as you scroll."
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

Whether a used product gets repaired, reused or recycled depends on facts about it: what it is, what is in it, what it is made of. Photos could supply those facts. My review asks how far computer vision, software that reads photos, can do that, and how often anyone has tested it on photos taken at a repair shop or a recycler.

As you scroll, the fan comes apart, from product to parts to materials. The review sorts each task by physical scale and kind of information into {cells} cells, and each cell on the page opens its evidence and rating. At reuse, between the repair shop and the recycler, the washing-machine study still read {reuse} of model numbers (Sterkens et al., 2023). Most of the drop comes at the recycler.

The read-outs on the fan are illustrations: no image analysis ran on the drawing. A "What if?" button lets you change the evidence and see how a rating would move.
