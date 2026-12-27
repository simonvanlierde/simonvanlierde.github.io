---
title: r9lab-vocabulary
description: "I built a vocabulary for repair and disassembly records. It gives product types, components and materials stable IDs using SKOS, a web standard for publishing vocabularies, and links them to outside classifications. The vocabulary is experimental, and its labels and mappings may still change."
repo: https://github.com/simonvanlierde/r9lab-vocabulary
artefact: SKOS vocabulary
language: python
stage: describe-and-link
kind: check-or-standard
tags:
  - SKOS
  - SSSOM
  - linked data
  - Python
tooling:
  - project-templates
  - citesync
order: 10
---

R9lab records what people find when they take products apart. In its material field, `PC` means polycarbonate. As a product keyword it could mean personal computer. [I put the field in the tag's ID](https://github.com/simonvanlierde/r9lab-vocabulary/blob/dd675cc2bac2b2c0beedd5c731559a1af43a6efa/docs/decisions/0008-tag-ids-carry-their-field.md#L8-L33), so matching the records to the vocabulary keeps the meanings separate.

Sometimes the field is not enough. “Fan blades” might refer to the blades and hub or to the whole fan with its motor. Those are [different entries in the vocabulary](https://github.com/simonvanlierde/r9lab-vocabulary/blob/dd675cc2bac2b2c0beedd5c731559a1af43a6efa/docs/tag-concept-proposals.md#L13), so the tag alone stays unmapped. The published table can include unreviewed suggestions. [A mapping is marked as reviewed](https://github.com/simonvanlierde/r9lab-vocabulary/blob/dd675cc2bac2b2c0beedd5c731559a1af43a6efa/docs/review-protocol.md#L60-L70) only when someone agrees and nobody rejects it.
