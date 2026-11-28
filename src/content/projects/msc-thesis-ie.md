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

My MSc thesis estimated how much cooling the buildings of The Hague need, and what that costs in electricity, emissions and materials. It sorts every building in the national register into types and runs an hour-by-hour heat balance on each with measured weather.

I later rebuilt it as a pipeline, and one result changed. The thesis warmed the whole city by the same fixed amount for the heat island effect, one value by day and one by night. The current model gives each building its own local value and scales it with the weather and the time of day. With that and 2021 to 2025 weather, today's cooling demand comes out at 527 GWh a year, where the thesis had 1,118. An estimated 54% of that demand goes unmet, and the gap is worst in the lower-income neighbourhoods.

A new dataset release is still to come.
