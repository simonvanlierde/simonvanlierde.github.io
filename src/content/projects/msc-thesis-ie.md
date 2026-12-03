---
title: msc-thesis-ie
line: "Cooling demand and impact of a city's buildings from open data"
description: "I rebuilt the model from my MSc Industrial Ecology thesis (Leiden / TU Delft) as a pipeline that reruns from public Dutch data. It estimates how much cooling each building in The Hague needs, and the electricity, emissions and materials that cooling costs. Offices have {office_area} of the floor area but cause {office_ghg} of the greenhouse-gas emissions from cooling."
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
    source: https://github.com/simonvanlierde/msc-thesis-ie/blob/9cd999fc42106a7b0272f91ab33f49617600efb9/README.md#L36
    as_of: "2026-12-01"
  office_ghg:
    value: "79%"
    source: https://github.com/simonvanlierde/msc-thesis-ie/blob/9cd999fc42106a7b0272f91ab33f49617600efb9/README.md#L37
    as_of: "2026-12-01"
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

Cities run warmer than the countryside around them. That extra warmth, the urban heat island, adds to the cooling a building needs. The model sorts every building in the national building register into types and runs an hour-by-hour heat balance on each with measured weather.

Cooling depends on the air temperature, so the model gives each building its own heat-island value from a map of air temperatures, and scales it with the weather and the hour.

Most homes in the model have no cooling installed. Much of the cooling they need goes unmet, and those rooms stay too warm.
