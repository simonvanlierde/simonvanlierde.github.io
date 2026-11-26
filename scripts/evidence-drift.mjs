// Prints the drift issue's sections for src/data/upstream.json, cardImages.json, codemeta.json and the figures typed
// into src/content/projects (see evidenceDrift, staleEntries and staleFigures in evidence.mjs).
// Reads only committed files, so it needs no network. scripts/check-drift.sh runs it.

import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import { leftOut, upstream } from "../src/data/upstream.ts";
import { evidenceDrift, staleEntries, staleFigures } from "./evidence.mjs";

const data = async (name) => JSON.parse(await readFile(resolve(import.meta.dirname, "../src/data", name), "utf8"));
const up = await data("upstream.json");
const today = new Date().toISOString().slice(0, 10);
const projectsDir = resolve(import.meta.dirname, "../src/content/projects");
const projects = Object.fromEntries(
  await Promise.all(
    (await readdir(projectsDir))
      .filter((file) => file.endsWith(".md"))
      .map(async (file) => [file.slice(0, -3), await readFile(resolve(projectsDir, file), "utf8")]),
  ),
);

process.stdout.write(
  evidenceDrift({
    curated: upstream,
    leftOut,
    merged: up.prs,
    fetchedAt: up.fetched_at,
    today,
  }) +
    staleEntries("src/data/cardImages.json", await data("cardImages.json"), today) +
    staleEntries("src/data/codemeta.json", await data("codemeta.json"), today) +
    staleFigures(projects, today),
);
