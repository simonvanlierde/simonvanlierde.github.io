---
title: sensebank
description: "I built sensebank to check multilingual word lists for my drawing game. It stores words in plain-text YAML with a stable concept ID, a source and a review state, and exports the list in the game's original format. The web interface is planned."
repo: https://github.com/simonvanlierde/sensebank
artefact: word-list tool
language: python
tags:
  - Python
  - YAML
  - multilingual
category: personal
order: 8
---

In my drawing game Six Second Scribbles, different prompts in the same round can end up accepting the same guess. Sometimes that's deliberate. [I put those exceptions in the word list](https://github.com/simonvanlierde/sensebank/blob/94a4500fcfcec52684b873130ffffd197828c682/docs/design.md#L41-L47), so the checker can separate a new collision from an allowed overlap. It also spots exceptions the list no longer needs.

A person reviews proposed edits in a [spreadsheet](https://github.com/simonvanlierde/sensebank/blob/94a4500fcfcec52684b873130ffffd197828c682/README.md#L39-L53). Someone can write the suggestions by hand or ask a model to make them, but Sensebank itself doesn't call a model. If the label or accepted answers a row would change have been edited since the sheet was made, [Sensebank refuses to overwrite them](https://github.com/simonvanlierde/sensebank/blob/94a4500fcfcec52684b873130ffffd197828c682/docs/design.md#L137-L150).
