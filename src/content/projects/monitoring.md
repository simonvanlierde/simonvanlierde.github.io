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
    as_of: "2026-11-27"
  hours:
    value: "19"
    source: https://github.com/CMLPlatform/monitoring/blob/main/docs/adr/0002-hub-and-spoke-observability.md
    as_of: "2026-11-27"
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

Several CML projects run on their own servers, at very different stages, with one part-time operator and no budget. I need to know when one of them stops reporting.

One host runs Grafana, Loki, Tempo and Prometheus, and each project server sends its metrics, logs and traces there. I left out the hosted free tier. Container logs can quote research and personal data in their error lines, and sending those to a US-operated service is a GDPR problem. Each reporting environment adds about 1,400 metric series, and the hub warns at 30,000.

In August the alert for a silent server fired on a real outage and cleared when the server came back. Only R9lab reports to the hub today.
