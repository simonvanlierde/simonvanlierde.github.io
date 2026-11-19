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
layer: tools-and-apps
threads:
  - circular-data-economy
  - open-and-reproducible-ml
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
---
