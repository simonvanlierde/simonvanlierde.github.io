---
title: monitoring
line: "Shared observability for the institute's services"
description: "A backup container once crash-looped {restarts} times over {hours} hours while every monitor read green. So I redesigned CML's shared monitoring: now a scheduled job that stops checking in raises an alarm. Logs, traces and metrics come in through OpenTelemetry and link up in Grafana, and R9lab sends to it today."
repo: https://github.com/CMLPlatform/monitoring
language: python
first_release: "2026-07-05"
artefact: observability stack
tags:
  - OpenTelemetry
  - Grafana stack
  - Docker Compose
  - OpenTofu
order: 6
figures:
  restarts:
    value: "668"
    source: https://github.com/CMLPlatform/monitoring/blob/main/docs/adr/0002-hub-and-spoke-observability.md
    as_of: "2026-08-20"
  hours:
    value: "19"
    source: https://github.com/CMLPlatform/monitoring/blob/main/docs/adr/0002-hub-and-spoke-observability.md
    as_of: "2026-08-20"
layer: software
threads:
  - built-to-scale-and-last
serves:
  - builders
stage: infrastructure
kind: platform
stack:
  - OpenTelemetry
  - Grafana
  - Loki
  - Tempo
  - Prometheus
  - OpenTofu
---
