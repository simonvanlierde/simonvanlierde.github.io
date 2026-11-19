---
title: msc-thesis-ie
line: "Cooling demand and impact of a city's buildings from open data"
description: "In The Hague, offices have {office_area} of the floor area but cause {office_ghg} of the greenhouse-gas emissions from cooling. I rebuilt the model from my MSc Industrial Ecology thesis (Leiden / TU Delft) as a Snakemake pipeline: an hourly heat balance for buildings in The Hague from the Dutch building register (BAG), followed by LCA."
repo: https://github.com/simonvanlierde/msc-thesis-ie
language: python
demo: https://simonvanlierde.com/msc-thesis-ie/
artefact: thesis + dashboard
tags:
  - Python
  - Snakemake
  - LCA
  - Geospatial
links:
  - label: Thesis manuscript
    url: https://repository.tudelft.nl/record/uuid:32222863-536f-464a-b8c6-6c2283a7249a
  - label: Zenodo dataset
    url: https://doi.org/10.5281/zenodo.8344580
    license: https://spdx.org/licenses/CC-BY-4.0.html
tooling:
  - citesync
order: 11
figures:
  office_area:
    value: "11%"
    source: https://github.com/simonvanlierde/msc-thesis-ie#key-findings
    as_of: "2026-10-28"
  office_ghg:
    value: "79%"
    source: https://github.com/simonvanlierde/msc-thesis-ie#key-findings
    as_of: "2026-10-28"
layer: data
threads:
  - circular-data-economy
serves:
  - researchers
could_serve:
  - policy
extracts:
  - reservoir: buildings
    stock: 59381
    unit: buildings
    source: https://github.com/simonvanlierde/msc-thesis-ie/blob/main/dashboard/README.md
    as_of: "2026-10-28"
stage: model-and-assess
kind: tool
stack:
  - Snakemake
  - GeoPandas
  - pandas
  - rasterio
  - React
  - Vite
  - MapLibre
  - Nivo
reads:
  - id: bag
    proof: "https://github.com/simonvanlierde/msc-thesis-ie/blob/299b0c6f1872f132ae0154bc0e5327c214107e80/README.md#L43"
---
