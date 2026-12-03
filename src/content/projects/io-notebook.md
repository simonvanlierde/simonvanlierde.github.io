---
title: io-notebook
line: "Teaches input-output analysis step by step"
description: "I wrote a course on environmentally extended input-output analysis as a marimo notebook, an interactive Python notebook. It runs in your browser with nothing to install, and its self-checks rerun as you move the slider."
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
story_figures:
  sectors:
    value: "9"
    source: https://github.com/simonvanlierde/io-notebook/blob/25bd69776d250730f8d0a033f3fdc5ea90c10ab3/README.md#L7
    as_of: "2026-11-17"
---

Input-output analysis is the maths behind the carbon footprint of what an economy consumes. It starts from a table of what each sector buys from the others and works out the emissions behind every purchase, all the way up the supply chain. The notebook teaches it on a made-up economy of {sectors} sectors, in the notation of Miller and Blair's textbook.

It goes from the basic model to a scenario you change with a slider. Every cell that depends on the slider runs again when you move it, so the footprint changes as you drag. The closing checks follow the ones a scenario explorer runs against RaMa-Scene, a web platform for input-output scenarios from CML, Leiden University's Institute of Environmental Sciences. It needs only NumPy, which is why it can run in the browser.
