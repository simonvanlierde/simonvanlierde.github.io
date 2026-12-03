---
title: R9lab
line: "Open platform for recording what products are made of"
description: "I lead R9lab, an open platform for recording what products are made of. People take a product apart and record each part with its material, weight and photos, and other studies can use the records through its API."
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
    source: https://github.com/CMLPlatform/r9lab/blob/8b60520d7114d4030f8b7040d3d1575e1c76434c/docs/src/content/docs/project/index.md#L17
    as_of: "2026-12-02"
  repair_records:
    value: "400,000"
    source: https://github.com/CMLPlatform/r9lab/blob/8b60520d7114d4030f8b7040d3d1575e1c76434c/docs/src/content/docs/project/index.md#L25
    as_of: "2026-12-02"
  products:
    value: "78"
    source: https://github.com/CMLPlatform/r9lab/blob/8b60520d7114d4030f8b7040d3d1575e1c76434c/docs/src/content/docs/project/index.md#L38
    as_of: "2026-12-02"
  lab_products:
    value: "46"
    source: https://github.com/CMLPlatform/r9lab/blob/8b60520d7114d4030f8b7040d3d1575e1c76434c/docs/src/content/docs/project/index.md#L38
    as_of: "2026-12-02"
  workshop_products:
    value: "32"
    source: https://github.com/CMLPlatform/r9lab/blob/8b60520d7114d4030f8b7040d3d1575e1c76434c/docs/src/content/docs/project/index.md#L39
    as_of: "2026-12-02"
  components:
    value: "1,331"
    source: https://github.com/CMLPlatform/r9lab/blob/8b60520d7114d4030f8b7040d3d1575e1c76434c/docs/src/content/docs/project/index.md#L40
    as_of: "2026-12-02"
  images:
    value: "3,610"
    source: https://github.com/CMLPlatform/r9lab/blob/8b60520d7114d4030f8b7040d3d1575e1c76434c/docs/src/content/docs/project/index.md#L40
    as_of: "2026-12-02"
---

To work out a product's environmental footprint with a life-cycle assessment (LCA), you need to know what the product is made of. That data is mostly closed and slow to produce. The Global LCA Data Access network listed about {lca_datasets} datasets, and small expert teams cannot keep up with the new products reaching the market.

Repairers and dismantlers open products every day. Repair groups already keep more than {repair_records} records of what broke and whether it was fixed, but those leave out the parts, their weights and what they look like. R9lab records that. It has a phone app for recording a product part by part with photos, a server that stores the records, and a public site for browsing them.

A pilot covered {products} products. Of those, {lab_products} were taken apart in a lab and {workshop_products} at the pilot workshops, mostly by LCA practitioners and researchers. Together they gave {components} component records and {images} images. The lab records went into more detail than the workshop ones. Nobody has tried it yet with repairers and dismantlers at work.

I lead the project and built nearly all of it, starting from a collaborator's first prototype of the interface.
