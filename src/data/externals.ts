// The field's libraries and datasets that projects relate to. A library with merged PRs takes its
// name and PR count from upstream.ts; this file adds its stage, or marks it outside the stages.
import { statsSource } from "./provenance.ts";
import stats from "./stats.json" with { type: "json" };
import merged from "./upstream.json" with { type: "json" };
import { upstream } from "./upstream.ts";
import type { Stage } from "./vocabulary.gen.ts";

/** A number with its unit, the page it comes from and the date it holds for. */
export interface Quantity {
  value: number;
  unit: string;
  source: string;
  as_of: string;
}

export interface ExternalItem {
  /** `owner/repo` for a library, kebab-case for a dataset. */
  id: string;
  type: "library" | "dataset";
  name: string;
  url: string;
  stage?: Stage;
  /** For a library in the stages: its group in the figure's library column (`libraryFamilies`). */
  family?: string;
  /** A general developer tool: listed, but left off the figure of the field's stages. */
  outside?: true;
  /** For a dataset: the project that publishes it. */
  published_by?: string;
  license?: string;
  quantities: Quantity[];
}

const libraryStage: Record<string, Stage> = {
  "codemeta/codemeta": "describe-and-link",
  "sentier-dev/sentier_data_tools": "describe-and-link",
  "oie-mines-paristech/lca_algebraic": "model-and-assess",
  "SALib/SALib": "model-and-assess",
  "LCA-ActivityBrowser/activity-browser": "model-and-assess",
  "IndEcol/pymrio": "model-and-assess",
  "IndEcol/country_converter": "model-and-assess",
  "brightway-lca/brightway2-calc": "model-and-assess",
  "brightway-lca/brightway2-io": "model-and-assess",
  "brightway-lca/bw_simapro_csv": "model-and-assess",
  "brightway-lca/bw_processing": "model-and-assess",
  "brightway-lca/matrix_utils": "model-and-assess",
  "IAMconsortium/pyam": "model-and-assess",
  "electricitymaps/electricitymaps-contrib": "collect",
  "polca/premise": "model-and-assess",
  "GreenDelta/olca-ipc.py": "model-and-assess",
  "brightway-lca/stats_arrays": "model-and-assess",
  "brightway-lca/bw_timex": "model-and-assess",
  "pik-piam/flodym": "model-and-assess",
  "Boavizta/boaviztapi": "model-and-assess",
  "mlco2/codecarbon": "model-and-assess",
  "pyOpenSci/python-package-guide": "publish-and-reuse",
  "Pseudomanifold/latex-credits": "publish-and-reuse",
  "NLeSC/python-template": "infrastructure",
  "brightway-lca/brightway2-data": "infrastructure",
};

/** The groups of the figure's library column, in order. */
export const libraryFamilies = ["Metadata", "Other modelling tools", "Brightway", "Packaging and credits"] as const;

const libraryFamily = (repo: string): (typeof libraryFamilies)[number] =>
  repo.startsWith("brightway-lca/")
    ? "Brightway"
    : ["codemeta/codemeta", "sentier-dev/sentier_data_tools"].includes(repo)
      ? "Metadata"
      : ["pyOpenSci/python-package-guide", "NLeSC/python-template", "Pseudomanifold/latex-credits"].includes(repo)
        ? "Packaging and credits"
        : "Other modelling tools";

export const outsideRepos = new Set([
  "SchemaStore/schemastore",
  "frankie567/reauth",
  "sabuhish/fastapi-mail",
  "streetsidesoftware/cspell-dicts",
  "tailscale/hujson",
]);

const contributed = upstream.map(
  (library): ExternalItem => ({
    id: library.repo,
    type: "library",
    name: library.name,
    url: `https://github.com/${library.repo}`,
    ...(outsideRepos.has(library.repo)
      ? { outside: true }
      : { stage: libraryStage[library.repo], family: libraryFamily(library.repo) }),
    quantities: [
      {
        value: library.prs.length,
        unit: "merged pull requests",
        source: `https://github.com/${library.repo}/pulls?q=is%3Apr+is%3Amerged+author%3Asimonvanlierde`,
        as_of: merged.as_of,
      },
    ],
  }),
);

// Benchmarked or cross-checked, with no PRs of mine.
const otherLibraries: ExternalItem[] = [
  {
    id: "brightway-lca/bw_graph_tools",
    type: "library",
    name: "Brightway (bw_graph_tools)",
    url: "https://github.com/brightway-lca/bw_graph_tools",
    stage: "model-and-assess",
    family: "Brightway",
    quantities: [],
  },
];

const ccBy = "https://spdx.org/licenses/CC-BY-4.0.html";
const r9labCount = (value: number, unit: string): Quantity => ({
  value,
  unit,
  source: statsSource,
  as_of: stats.as_of,
});

// A dataset takes the stage of the project that publishes it, or of the one that reads it.
const datasets: ExternalItem[] = [
  {
    id: "r9lab-records",
    type: "dataset",
    stage: "collect",
    name: "R9lab teardown records",
    url: "https://api.r9lab.io",
    published_by: "r9lab",
    quantities: [
      r9labCount(stats.totals.teardowns, "teardowns"),
      r9labCount(stats.totals.parts, "parts"),
      r9labCount(stats.totals.images, "images"),
    ],
  },
  {
    id: "hague-cooling-data",
    type: "dataset",
    stage: "model-and-assess",
    name: "The Hague cooling-demand GIS data, v0.0.3",
    url: "https://doi.org/10.5281/zenodo.8344580",
    published_by: "msc-thesis-ie",
    license: ccBy,
    quantities: [],
  },
  {
    id: "bag",
    type: "dataset",
    stage: "model-and-assess",
    name: "BAG building register",
    url: "https://api.pdok.nl/kadaster/bag/ogc/v2",
    quantities: [],
  },
  {
    id: "exiobase-3-3-sm",
    type: "dataset",
    stage: "analyse-at-scale",
    name: "EXIOBASE v3.3.sm",
    url: "https://doi.org/10.5281/zenodo.3533196",
    license: ccBy,
    quantities: [
      {
        value: 49,
        unit: "regions",
        source: "https://github.com/simonvanlierde/ramascene-explorer/blob/main/data/regions.json",
        as_of: "2026-10-13",
      },
    ],
  },
  {
    id: "ramascene-embodied",
    type: "dataset",
    stage: "analyse-at-scale",
    name: "embodied.parquet, 155 scenarios",
    url: "https://github.com/simonvanlierde/ramascene-explorer/releases/tag/data-2011-r2",
    published_by: "ramascene-explorer",
    quantities: [
      {
        value: 52.1,
        unit: "MB",
        source: "https://github.com/simonvanlierde/ramascene-explorer/releases/tag/data-2011-r2",
        as_of: "2026-11-01",
      },
    ],
  },
  {
    id: "ai4ie-literature",
    type: "dataset",
    stage: "publish-and-reuse",
    name: "AI4IE literature list",
    url: "https://github.com/simonvanlierde/awesome-ai4ie/blob/main/src/data/literature.yaml",
    published_by: "ai4ie",
    license: ccBy,
    quantities: [
      {
        value: 75,
        unit: "entries",
        source: "https://github.com/simonvanlierde/awesome-ai4ie/blob/main/src/data/literature.yaml",
        as_of: "2026-10-19",
      },
    ],
  },
  {
    id: "taxonomy-ratings",
    type: "dataset",
    stage: "collect",
    name: "Taxonomy ratings",
    url: "https://github.com/simonvanlierde/cv-ie-taxonomy/blob/main/src/data/taxonomy.json",
    published_by: "cv-ie-taxonomy",
    license: ccBy,
    quantities: [],
  },
  {
    id: "codemeta-crosswalks",
    type: "dataset",
    stage: "describe-and-link",
    name: "CodeMeta crosswalks",
    url: "https://github.com/codemeta/codemeta/tree/master/crosswalks",
    license: "https://spdx.org/licenses/Apache-2.0.html",
    quantities: [
      {
        value: 46,
        unit: "crosswalks",
        source: "https://github.com/simonvanlierde/codemeta-drift#what-it-found-in-codemeta-2026-10-13",
        as_of: "2026-10-13",
      },
    ],
  },
];

export const externals: ExternalItem[] = [...contributed, ...otherLibraries, ...datasets];
