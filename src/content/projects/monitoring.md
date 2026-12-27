---
title: monitoring
line: "Shared observability for the institute's services"
description: "I redesigned the shared monitoring for the research servers at CML, Leiden University's Institute of Environmental Sciences. A backup container there once crashed and restarted {restarts} times in {hours} hours while every monitor read green. Now a server or a scheduled job that goes quiet raises an alarm."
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
    source: https://github.com/CMLPlatform/monitoring/blob/ccb0a862cbe4672f083ad413e2aa4a29c9f4efa2/docs/adr/0002-hub-and-spoke-observability.md#L16
    as_of: "2026-11-27"
  hours:
    value: "19"
    source: https://github.com/CMLPlatform/monitoring/blob/ccb0a862cbe4672f083ad413e2aa4a29c9f4efa2/docs/adr/0002-hub-and-spoke-observability.md#L16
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
story_figures:
  spokes:
    value: "18"
    source: https://github.com/CMLPlatform/monitoring/blob/ccb0a862cbe4672f083ad413e2aa4a29c9f4efa2/docs/RUNBOOK.md#L69
    as_of: "2026-11-30"
---

Several CML projects run on their own servers, at very different stages, with one part-time operator and no budget. Most monitors only sound when they see something go wrong. A server that has stopped reporting looks the same as a healthy one.

So I set up one central server, the hub. It runs Grafana for dashboards and alerts, with Loki, Tempo and Prometheus to store logs, traces and metrics. Each project server sends all of them there through OpenTelemetry, an open standard for that data, and the hub notices when a project stops sending. An outside service expects a check-in from every scheduled job, such as a backup, and raises the alarm when one doesn't come.

I chose not to use Grafana's hosted free service. Container logs can quote research and personal data in their error lines, and sending those to a US company is a GDPR problem.

In August the alert for a silent server fired on a real outage and cleared when the server came back. Only R9lab reports to the hub today, and it has room for roughly {spokes} more servers before it warns about its size.
