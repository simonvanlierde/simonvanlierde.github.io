// Keep repository-level evidence intact when grouping the six showcase entries.
// The snapshot records merge branches; the drift check requires each PR here or in leftOut.
import merged from "./upstream.json" with { type: "json" };

/**
 * Merged PRs kept off on purpose: `owner/repo#n` for one PR (list entries for my own projects or
 * employers), `owner/repo` for every PR in a repo I contribute to out of personal interest.
 */
export const leftOut = [
  "ASSERT-KTH/awesome-open-science-software#28",
  "helenahartmann/awesome-PhD#51",
  "open-wanderer/wanderer",
  "pogopaule/awesome-sustainability-jobs#21",
  "perma-id/w3id.org#7130",
  "perma-id/w3id.org#7306",
  "typst/packages#6284",
  "typst/packages#6377",
  "typst/packages#6420",
];

export interface UpstreamProject {
  name: string;
  repo: string;
  /** Results in prose. In a showcase group, one project brackets its strongest result. */
  what: string;
  prs: number[];
}

export const upstream: UpstreamProject[] = [
  {
    name: "lca_algebraic",
    repo: "oie-mines-paristech/lca_algebraic",
    what: "fixed truncated-normal and lognormal sampling, method lookup and a cache that went stale across time zones; sped up parameter expansion, and [cut the Sobol sensitivity analysis step from 3.13 s to 0.16 s in a 20-parameter benchmark] when second-order indices are not needed",
    prs: [106, 107, 108, 109, 110],
  },
  {
    name: "Brightway (bw2calc)",
    repo: "brightway-lca/brightway2-calc",
    what: "fixed normalized and weighted scores that went stale after a new impact assessment, and a cutoff that broke on negative scores; set lower bounds on five dependencies whose oldest releases broke it, set the job that tests those bounds back to Python 3.11 and stopped Renovate bumping it, and made UMFPACK's iterative refinement optional, which takes one solve of ecoinvent 3.12 from 10.5 ms to 3.7 ms with the reference BLAS when switched off, and let the same switch turn off PARDISO's refinement, which has made the default solve about 2.3× slower since MKL 2025.0",
    prs: [167, 168, 185, 186, 196, 197],
  },
  {
    name: "pymrio",
    repo: "IndEcol/pymrio",
    what: "[made extension calculations about 4× faster on EXIOBASE-sized tables] with the same results, later cut the same step on EXIOBASE 3.11.2 from 8.8 s to 4.6 s by speeding up the traded accounts and sharing one matrix across extensions, fixed three small bugs, and got the development test job passing again",
    prs: [179, 180, 181, 184],
  },
  {
    name: "Brightway (stats_arrays)",
    repo: "brightway-lca/stats_arrays",
    what: "stopped loading scipy.stats at import, which makes importing bw2calc and bw2data about 0.3 s faster, and fixed DiscreteUniform.ppf, which returned fractions and the excluded upper bound",
    prs: [43, 45],
  },
  {
    name: "pyam",
    repo: "IAMconsortium/pyam",
    what: "made filter() skip the regex scan for names missing from the data, which cut region processing in nomenclature from 57.3 s to 22.5 s on a 138,000-row sample, and sped up weighted aggregate_region() from 1.05 s to 0.37 s on 921,000 rows and fixed the error it raised for a list of variables without subregions",
    prs: [1016, 1019],
  },
  {
    name: "flodym",
    repo: "pik-piam/flodym",
    what: "[made lifetime extension about 9× faster], and stopped it overwriting the model's parameters",
    prs: [198],
  },
  {
    name: "bw_timex",
    repo: "brightway-lca/bw_timex",
    what: "[made building the time-explicit matrices 3 to 4× faster], with identical matrices and scores",
    prs: [244],
  },
  {
    name: "premise",
    repo: "polca/premise",
    what: "[fixed two bugs in how external scenarios apply efficiency changes], one of which scaled flows they were meant to leave alone",
    prs: [316, 317],
  },
  {
    name: "Activity Browser",
    repo: "LCA-ActivityBrowser/activity-browser",
    what: "[kept parameter amounts editable], loaded scenario files with empty keys, counted a Monte Carlo seed of 0 as a seed, kept the impacts of activities with an empty field when aggregating contributions, and checked the online project templates once per session",
    prs: [1743, 1744, 1754, 1766],
  },
  {
    name: "SALib",
    repo: "SALib/SALib",
    what: "let ProblemSpec take samples and results as plain lists, honoured a random seed of 0, drew the delta subset without replacement, added tests for the sampling and analysis command-line tools, and made the analyze CLI validate inputs like ProblemSpec, use the analysis defaults and read radial resamples, and stopped the delta analysis adding the bootstrap sampling bias to its estimate in raw mode, and made ProblemSpec reject a problem whose parameters all share one group, and computed the Sobol bootstrap intervals from resample counts, which takes a second-order analysis of 10 factors with N = 4,096 from 1.42 s to 25.7 ms",
    prs: [700, 706, 710, 713, 714, 715, 718, 722],
  },
  {
    name: "country_converter",
    repo: "IndEcol/country_converter",
    what: "made convert() index the country data once per call instead of once per name, which takes 10,000 ISO3 codes to short names from 10.1 s to 0.08 s and 10,000 names to ISO3 codes from 2.49 s to 0.90 s",
    prs: [177],
  },
  {
    name: "Brightway (bw2data)",
    repo: "brightway-lca/brightway2-data",
    what: "upgraded deepdiff past two security advisories without breaking saved project revisions, brought back the faster Database.write with every sqlite cursor closed (27% faster than main on a synthetic database the size of ecoinvent), and set lower bounds on seven dependencies whose oldest releases broke it",
    prs: [295, 308, 309],
  },
  {
    name: "Brightway (bw2io)",
    repo: "brightway-lca/brightway2-io",
    what: "fixed backup and restore for full-hash projects, where a backup could be taken from the wrong directory and a restore could come back empty",
    prs: [352],
  },
  {
    name: "Brightway (bw_processing)",
    repo: "brightway-lca/bw_processing",
    what: "made grouping a datapackage's resources linear in their number, where it took quadratic time with many small groups, and required an fsspec version the library works with",
    prs: [113, 115],
  },
  {
    name: "Brightway (matrix_utils)",
    repo: "brightway-lca/matrix_utils",
    what: "stopped checking every group against the whole package, which was quadratic in the number of groups, and fixed a KeyError on a resource with no group; together with the bw_processing change, building a MappedMatrix from 16,000 one-entry groups goes from 45.8 s to 3.0 s",
    prs: [48],
  },
  {
    name: "Brightway (bw_simapro_csv)",
    repo: "brightway-lca/bw_simapro_csv",
    what: "declared three dependencies it imported but never listed, and left the tests, which could not run without their fixtures, out of the source distribution",
    prs: [49, 50],
  },
  {
    name: "Electricity Maps",
    repo: "electricitymaps/electricitymaps-contrib",
    what: "replaced Great Britain's pumped hydro capacity of 11,080 MW, almost four times what is installed, with the 2,900 MW the national energy statistics give, and gave Victoria, Australia, brown coal emission factors in place of the IPCC coal default, which counted its coal emissions about 35% too low",
    prs: [8930, 8931],
  },
  {
    name: "Boavizta API",
    repo: "Boavizta/boaviztapi",
    what: "fixed a missing use-phase impact factor and accepted zero-valued bounds for impact criteria that returned 'not implemented'",
    prs: [583],
  },
  {
    name: "CodeCarbon",
    repo: "mlco2/codecarbon",
    what: "added the Intel Core i9-14900F, K, KF and KS to the CPU power table",
    prs: [1492],
  },
  {
    name: "CodeMeta",
    repo: "codemeta/codemeta",
    what: "fixed the GitHub crosswalk, which mapped a project's name to its owner/repo path",
    prs: [505],
  },
  {
    name: "SchemaStore",
    repo: "SchemaStore/schemastore",
    what: "added sourceledger's config schema, and fixed a schema that failed its own valid tests under draft-07",
    prs: [6522, 6531],
  },
  {
    name: "hujson",
    repo: "tailscale/hujson",
    what: "accepted a final line comment with no newline after it, as the JWCC specification allows",
    prs: [60],
  },
  {
    name: "pyOpenSci Python package guide",
    repo: "pyOpenSci/python-package-guide",
    what: "updated the tutorials for project URL labels and PEP 735 dependency groups, and fixed a version pin that does not exist",
    prs: [823, 824, 827],
  },
  {
    name: "NLeSC Python template",
    repo: "NLeSC/python-template",
    what: "trimmed the keywords a new package gets and dropped empty ones, made tox run the generated package's tests, and fixed tests for quotes in package descriptions",
    prs: [715, 716, 718],
  },
  {
    name: "latex-credits",
    repo: "Pseudomanifold/latex-credits",
    what: "kept escaped characters in author names from breaking compilation or changing the printed name, and prepared the package for CTAN with a manual and an upload bundle",
    prs: [13, 14],
  },
  {
    name: "reauth",
    repo: "frankie567/reauth",
    what: "turned a malformed OAuth2 ID token into the library's own token-exchange error instead of a raw PyJWT one",
    prs: [34],
  },
  {
    name: "openLCA Python client",
    repo: "GreenDelta/olca-ipc.py",
    what: "fixed deletion of data quality systems, and JSON-RPC error handling that crashed get_all and lost a failed simulation's error",
    prs: [48, 49],
  },
  {
    name: "fastapi-mail",
    repo: "sabuhish/fastapi-mail",
    what: "improved Redis connection handling and let it reuse an existing connection",
    prs: [283, 284],
  },
  {
    name: "cspell-dicts",
    repo: "streetsidesoftware/cspell-dicts",
    what: "added the notebook file type and new technical terms",
    prs: [5339, 5364],
  },
  {
    name: "sentier_data_tools",
    repo: "sentier-dev/sentier_data_tools",
    what: "improved IRI handling",
    prs: [2],
  },
];

export const upstreamShowcase = [
  {
    name: "Brightway",
    projects: [
      "brightway-lca/brightway2-calc",
      "brightway-lca/brightway2-data",
      "brightway-lca/brightway2-io",
      "brightway-lca/bw_processing",
      "brightway-lca/matrix_utils",
      "brightway-lca/bw_simapro_csv",
      "brightway-lca/stats_arrays",
      "brightway-lca/bw_timex",
    ],
  },
  { name: "Activity Browser", projects: ["LCA-ActivityBrowser/activity-browser"] },
  { name: "premise", projects: ["polca/premise"] },
  { name: "pymrio", projects: ["IndEcol/pymrio"] },
  { name: "lca_algebraic", projects: ["oie-mines-paristech/lca_algebraic"] },
  { name: "flodym", projects: ["pik-piam/flodym"] },
].map((group) => {
  const projects = group.projects.map((repo) => {
    const project = upstream.find((entry) => entry.repo === repo);
    if (!project) throw new Error(`Missing upstream evidence for ${repo}`);
    return project;
  });
  const leads = projects.flatMap((project) => {
    const text = project.what.match(/\[(.+?)\]/)?.[1];
    return text ? [{ project, text }] : [];
  });
  if (leads.length !== 1) throw new Error(`${group.name} needs one [strongest result], has ${leads.length}`);
  return { name: group.name, projects, lead: leads[0] };
});

/** Every merged PR in `upstream`; the CV's "(N pull requests in all)" shows this. */
export const mergedPrCount = upstream.reduce((sum, project) => sum + project.prs.length, 0);

// The export writes "(50 merged pull requests in all, counted 19 November 2026)"; older ones "(41 pull requests in all)".
const prCountPhrase = /\(\d+ (?:merged )?pull requests in all(?:, counted [^)]*)?\)/;

/** The CV export is written elsewhere, so its PR count is replaced by the data's at build time. */
export function stampPrCount(text: string, count = mergedPrCount) {
  if (!prCountPhrase.test(text)) throw new Error("the CV has no '(N merged pull requests in all)' to update");
  return text.replace(prCountPhrase, `(${count} merged pull requests in all)`);
}

/** `what` as printed, without the bracket that marks the strongest result. */
export const plainWhat = (project: UpstreamProject) => project.what.replace(/[[\]]/g, "");

export const alsoMerged = upstream.filter(
  (project) => !upstreamShowcase.some((group) => group.projects.includes(project)),
);

/**
 * A project's PRs in its own order, grouped by the branch they were merged into. The default
 * branch comes first with `base` unset. A PR merged into another branch (say `dev`) gets the
 * branch named, since that work is not on the default branch yet. A PR missing from the
 * snapshot counts as the default branch until the next refresh.
 */
export function prGroups(project: UpstreamProject, prs = merged.prs): { base?: string; prs: number[] }[] {
  const groups = new Map<string | undefined, number[]>([[undefined, []]]);
  for (const number of project.prs) {
    const pr = prs.find((p) => p.repo.toLowerCase() === project.repo.toLowerCase() && p.number === number);
    const base = pr && pr.base !== pr.default_branch ? pr.base : undefined;
    if (!groups.has(base)) groups.set(base, []);
    groups.get(base)?.push(number);
  }
  return [...groups].filter(([, numbers]) => numbers.length).map(([base, numbers]) => ({ base, prs: numbers }));
}
