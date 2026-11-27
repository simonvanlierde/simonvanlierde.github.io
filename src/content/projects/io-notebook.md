---
title: io-notebook
line: "Teaches input-output analysis step by step"
description: "a marimo course on environmentally extended input-output analysis that runs in the browser, with self-checks that rerun as you move the sliders."
repo: https://github.com/simonvanlierde/io-notebook
language: python
demo: https://simonvanlierde.com/io-notebook/
artefact: teaching notebook
category: minor
order: 3
serves:
  - researchers
stage: model-and-assess
kind: resource
stack:
  - marimo
  - NumPy
---

I wanted to play around a bit, and this notebook came out of it. It teaches input-output analysis, the maths behind the carbon footprint of what an economy consumes, on a made-up economy of 9 sectors.

In 21 cells it goes from the basic model to a scenario you change with a slider, and it ends by checking its own answers. It needs only numpy, so it runs in the browser with nothing to install.
