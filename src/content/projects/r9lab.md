---
title: R9lab
line: "Open platform for recording what products are made of"
description: "R9lab records what products are made of by taking them apart, component by component. Researchers and students collect parts, materials and photos in an open platform, with an API for using the records in other studies."
repo: https://github.com/CMLPlatform/r9lab
language: typescript
first_release: "2025-07-31"
demo: https://app.r9lab.io
artefact: research platform
tags:
  - Python
  - TypeScript
  - industrial ecology
links:
  - label: Documentation
    url: https://docs.r9lab.io
tooling:
  - monitoring
  - jsonvet
serves:
  - researchers
could_serve:
  - practitioners
  - policy
  - builders
order: 0
stage: collect
kind: platform
stack:
  - FastAPI
  - SQLAlchemy
  - PostgreSQL
  - Redis
  - OpenTelemetry
  - Expo
  - React Native
  - Astro
  - Starlight
builds_on:
  - id: sabuhish/fastapi-mail
    proof: "https://github.com/CMLPlatform/r9lab/blob/77d89f6ca4c596fd14e536021f9f861018298710/backend/pyproject.toml#L22"
story_figures:
  lca_datasets:
    value: "130,000"
    source: https://github.com/CMLPlatform/r9lab/blob/7ca3164af2613730a16fbace9b4b90690f88d0fb/docs/src/content/docs/project/index.md#L17
    as_of: "2026-11-18"
  repair_records:
    value: "400,000"
    source: https://github.com/CMLPlatform/r9lab/blob/7ca3164af2613730a16fbace9b4b90690f88d0fb/docs/src/content/docs/project/index.md#L25
    as_of: "2026-11-18"
  products:
    value: "78"
    source: https://github.com/CMLPlatform/r9lab/blob/7ca3164af2613730a16fbace9b4b90690f88d0fb/docs/src/content/docs/project/index.md#L38
    as_of: "2026-11-18"
  lab_products:
    value: "46"
    source: https://github.com/CMLPlatform/r9lab/blob/7ca3164af2613730a16fbace9b4b90690f88d0fb/docs/src/content/docs/project/index.md#L38
    as_of: "2026-11-18"
  workshop_products:
    value: "32"
    source: https://github.com/CMLPlatform/r9lab/blob/7ca3164af2613730a16fbace9b4b90690f88d0fb/docs/src/content/docs/project/index.md#L39
    as_of: "2026-11-18"
  components:
    value: "1,331"
    source: https://github.com/CMLPlatform/r9lab/blob/7ca3164af2613730a16fbace9b4b90690f88d0fb/docs/src/content/docs/project/index.md#L40
    as_of: "2026-11-18"
  images:
    value: "3,610"
    source: https://github.com/CMLPlatform/r9lab/blob/7ca3164af2613730a16fbace9b4b90690f88d0fb/docs/src/content/docs/project/index.md#L40
    as_of: "2026-11-18"
---

To work out a product's environmental footprint you need to know what it is made of. That data is mostly closed and slow to produce: about {lca_datasets} datasets are openly listed, against millions of products on sale. Meanwhile repairers and dismantlers open products every day, and R9lab is a platform for recording what they find inside. Researchers and students at CML use it today.

It has a phone app for recording a product part by part with photos, a server that stores the records, and a public site for browsing them. Repair groups already keep more than {repair_records} records of what broke and whether it was fixed. R9lab adds what those leave out: the parts, their weights and what they look like.

A pilot covered {products} products: {lab_products} taken apart in a lab, and {workshop_products} at the workshops, whose participants were mostly life-cycle assessment practitioners and researchers. It produced {components} component records and {images} images. The lab records went much deeper than the workshop ones. Use by repairers and dismantlers themselves is still untested.

I lead the project and built nearly all of it, starting from a collaborator's first prototype of the interface.
