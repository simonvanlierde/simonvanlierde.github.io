---
title: cml-gallery
line: "Gallery of the institute's demos"
description: "I built a prototype gallery for the software, data and models made at CML, Leiden University's Institute of Environmental Sciences. Visitors search and filter the projects in the browser, and each project is one text file that a colleague can add."
repo: https://github.com/CMLPlatform/cml-gallery
language: javascript
demo: https://cmlplatform.github.io/cml-gallery/
artefact: project gallery
category: minor
order: 2
serves:
  - researchers
  - public
stage: publish-and-reuse
kind: resource
stack:
  - Astro
---

CML has no single place where colleagues can show the software, data and models they build. I made this prototype to propose one, so it is not an official CML site.

Adding a project has to cost almost nothing. An entry is one Markdown file, plain text with a few labelled fields at the top, sent as a pull request, a proposed change on GitHub. There is no login and no content system to learn. The site checks every entry when it builds, so a missing or malformed field stops the build with a message that names the file, before a broken card goes online.

A weekly script can also find projects in CML's GitHub organisation and records on Zenodo, a research archive, and open drafts for them. A person reviews each draft before it appears.
