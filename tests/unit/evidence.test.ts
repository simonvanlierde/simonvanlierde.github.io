import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { promisify } from "node:util";
import {
  evidenceDrift,
  foldReleases,
  parseUpstream,
  releasesGraphql,
  searchUpstream,
  sortedReleases,
  staleEntries,
  staleFigures,
} from "../../scripts/evidence.mjs";
import {
  alsoMerged,
  mergedPrCount,
  prGroups,
  stampPrCount,
  upstream,
  upstreamShowcase,
} from "../../src/data/upstream.ts";
import { droppingPort } from "./driftRun.ts";

const run = promisify(execFile);
const root = resolve(import.meta.dirname, "../..");

const node = (repo: string, number: number) => ({
  number,
  title: `Change ${number}`,
  url: `https://github.com/${repo}/pull/${number}`,
  baseRefName: "main",
  mergedAt: "2026-01-02T03:04:05Z",
  repository: { nameWithOwner: repo, defaultBranchRef: { name: "main" } },
});

test("parseUpstream refuses an empty, partial or truncated search, so the last good file stays", () => {
  assert.throws(() => parseUpstream({ data: { search: { issueCount: 0, nodes: [] } } }), /no pull requests/);
  assert.throws(() => parseUpstream({ data: { search: { issueCount: 101, nodes: [node("a/b", 1)] } } }), /101/);
  const partial = { ...node("a/b", 1), baseRefName: null };
  assert.throws(() => parseUpstream({ data: { search: { issueCount: 1, nodes: [partial] } } }), /missing a field/);
  assert.throws(
    () => parseUpstream({ data: { search: { issueCount: 1, nodes: [{ ...node("a/b", 1), mergedAt: null }] } } }),
    /missing a field/,
  );
});

test("parseUpstream records each merge as a YYYY-MM-DD date", () => {
  const [parsed] = parseUpstream({ data: { search: { issueCount: 1, nodes: [node("a/b", 1)] } } });
  assert.equal(parsed.merged_at, "2026-01-02");
});

test("parseUpstream keeps each PR's title and URL, and refuses one without them", () => {
  const [parsed] = parseUpstream({ data: { search: { issueCount: 1, nodes: [node("a/b", 7)] } } });
  assert.equal(parsed.title, "Change 7");
  assert.equal(parsed.url, "https://github.com/a/b/pull/7");
  assert.throws(
    () => parseUpstream({ data: { search: { issueCount: 1, nodes: [{ ...node("a/b", 7), title: "" }] } } }),
    /missing a field/,
  );
});

test("searchUpstream reads every page of the search", async () => {
  const pages: Record<string, object> = {
    first: { issueCount: 2, pageInfo: { hasNextPage: true, endCursor: "p2" }, nodes: [node("a/b", 1)] },
    p2: { issueCount: 2, pageInfo: { hasNextPage: false, endCursor: "end" }, nodes: [node("a/b", 2)] },
  };
  const body = await searchUpstream(async ({ variables }: { variables: { after: string | null } }) => ({
    data: { search: pages[variables.after ?? "first"] },
  }));
  assert.deepEqual(
    parseUpstream(body).map((found: { number: number }) => found.number),
    [1, 2],
  );
});

const pr = (repo: string, number: number, base = "main") => ({
  repo,
  number,
  title: `Change ${number}`,
  url: `https://github.com/${repo}/pull/${number}`,
  base,
  merged_at: "2026-01-02",
  default_branch: "main",
});

test("the six showcase entries and also-merged line account for every curated repository once", () => {
  assert.deepEqual(
    upstreamShowcase.map((group) => group.name),
    ["Brightway", "Activity Browser", "premise", "pymrio", "lca_algebraic", "flodym"],
  );
  const projects = [...upstreamShowcase.flatMap((group) => group.projects), ...alsoMerged];
  assert.equal(new Set(projects.map((project) => project.repo)).size, upstream.length);
  assert.deepEqual(projects.map((project) => project.repo).sort(), upstream.map((project) => project.repo).sort());
  assert.deepEqual(
    upstreamShowcase[0].projects.map((project) => project.repo),
    [
      "brightway-lca/brightway2-calc",
      "brightway-lca/brightway2-data",
      "brightway-lca/brightway2-io",
      "brightway-lca/bw_processing",
      "brightway-lca/matrix_utils",
      "brightway-lca/bw_simapro_csv",
      "brightway-lca/stats_arrays",
      "brightway-lca/bw_timex",
    ],
  );
});

// Missing or unmerged contributions in the live snapshot are the drift issue's job, not a test's:
// the weekly refresh commits without CI.
test("lca_algebraic's PRs merged into dev are grouped under that branch", () => {
  const algebraic = upstream.find((project) => project.name === "lca_algebraic");
  assert.ok(algebraic);
  assert.deepEqual(prGroups(algebraic), [{ base: "dev", prs: [106, 107, 108, 109, 110] }]);
});

test("prGroups names the branch of PRs merged outside the default branch", () => {
  const project = { name: "x", repo: "Oie/Lca", what: "", prs: [106, 109, 110] };
  // 110 is not in the snapshot yet, so it counts as the default branch.
  assert.deepEqual(prGroups(project, [pr("oie/lca", 106, "dev"), pr("oie/lca", 109)]), [
    { base: undefined, prs: [109, 110] },
    { base: "dev", prs: [106] },
  ]);
});

test("evidenceDrift flags unlisted merged PRs, listed PRs not merged and a stale snapshot", () => {
  const report = evidenceDrift({
    curated: [{ name: "x", repo: "a/b", what: "", prs: [1, 2] }],
    leftOut: ["a/list#9", "A/Hobby"],
    merged: [pr("a/b", 1), pr("a/new", 5), pr("a/list", 9), pr("a/list", 10), pr("a/hobby", 3)],
    fetchedAt: "2026-09-01",
    today: "2026-10-29",
  });
  assert.match(report, /merged \[a\/new#5\]\(https:\/\/github\.com\/a\/new\/pull\/5\)/);
  assert.match(report, /merged \[a\/list#10\]/);
  // Each line carries the entry to paste into leftOut, so a PR that should stay off needs no lookup.
  assert.match(report, /add `"a\/new#5"` to `leftOut`/);
  assert.doesNotMatch(report, /a\/list#9|a\/b#1\b|a\/hobby/);
  assert.match(report, /listed `a\/b#2` is not among the merged/);
  assert.match(report, /was last fetched on 2026-09-01, 58 days ago/);
  assert.match(
    evidenceDrift({ curated: [], leftOut: [], merged: [], fetchedAt: undefined, today: "2026-10-29" }),
    /no fetched_at date/,
  );
});

test("evidenceDrift prints nothing when everything matches", () => {
  const curated = [{ name: "x", repo: "a/b", what: "", prs: [1] }];
  const args = { curated, leftOut: [], merged: [pr("a/b", 1)], fetchedAt: "2026-10-08", today: "2026-10-29" };
  assert.equal(evidenceDrift(args), "");
});

test("a failed refresh warns and leaves upstream.json alone", async () => {
  // A copy, so a broken failure path cannot overwrite the tracked snapshot.
  const file = join(await mkdtemp(join(tmpdir(), "evidence-")), "upstream.json");
  await copyFile(join(root, "src/data/upstream.json"), file);
  const before = await readFile(file, "utf8");
  // Every request goes through a proxy nothing listens on.
  const proxy = `http://127.0.0.1:${await droppingPort()}`;
  const { NO_PROXY: _a, no_proxy: _b, ...env } = process.env;
  const proxies = { HTTPS_PROXY: proxy, HTTP_PROXY: proxy, https_proxy: proxy, http_proxy: proxy };
  const { stdout } = await run("node", ["scripts/fetch-evidence.mjs"], {
    cwd: root,
    env: { ...env, ...proxies, GITHUB_TOKEN: "test", NODE_USE_ENV_PROXY: "1", EVIDENCE_OUT: file },
  });
  assert.match(stdout, /^::warning::fetch-evidence: POST .* failed: /m);
  assert.equal(await readFile(file, "utf8"), before);
});

test("staleEntries lists card entries fetched more than 21 days ago, never a manual one", () => {
  const report = staleEntries(
    "src/data/cardImages.json",
    {
      fresh: { fetched_at: "2026-10-20" },
      old: { fetched_at: "2026-10-01" },
      undated: {},
      handmade: { manual: true },
    },
    "2026-10-29",
  );
  assert.match(report, /`old` was last fetched on 2026-10-01/);
  assert.match(report, /`undated` was last fetched on no date/);
  assert.doesNotMatch(report, /`fresh`|`handmade`/);
  assert.equal(staleEntries("x", { fresh: { fetched_at: "2026-10-20" } }, "2026-10-29"), "");
});

test("staleFigures lists a figure older than 30 days whose source can change, never one read from a pull request", () => {
  const card = `---
title: Example
figures:
  old:
    value: "30"
    source: https://github.com/example/tool#what-it-found
    as_of: "2026-09-01"
  fresh:
    value: "36"
    source: https://github.com/example/tool#what-it-found
    as_of: "2026-10-20"
  pinned:
    value: "40,228"
    source: https://github.com/example/tool/pull/34
    as_of: "2026-09-01"
serves:
  - builders
story_figures:
  story_old:
    value: "6"
    source: https://github.com/example/tool#speed
    as_of: "2026-09-02"
---
`;
  const report = staleFigures({ tool: card, plain: "---\ntitle: No figures\n---\n" }, "2026-10-29");
  assert.match(report, /`tool` `old` is from 2026-09-01: https:\/\/github.com\/example\/tool#what-it-found/);
  assert.match(report, /`tool` `story_old` is from 2026-09-02/);
  assert.doesNotMatch(report, /`fresh`|`pinned`|`plain`|builders/);
  assert.equal(staleFigures({ plain: "---\ntitle: No figures\n---\n" }, "2026-10-29"), "");
});

test("foldReleases counts published releases only, keeps the latest, and reports the next page", () => {
  const repos = ["a/b", "a/c"];
  const node = (tagName: string, publishedAt: string, flags = {}) => ({
    tagName,
    publishedAt,
    isDraft: false,
    isPrerelease: false,
    ...flags,
  });
  const page = (nodes: object[], next: string | null = null) => ({
    releases: { nodes, pageInfo: { hasNextPage: !!next, endCursor: next } },
  });
  const acc = {};
  const more = foldReleases(
    acc,
    {
      data: {
        r0: page(
          [
            node("v1.3.0-rc1", "2026-06-01T00:00:00Z", { isPrerelease: true }),
            node("v1.2.0", "2026-05-06T07:08:09Z"),
            node("v9", "2026-07-01T00:00:00Z", { isDraft: true }),
          ],
          "c1",
        ),
        r1: page([]),
      },
    },
    repos,
  );
  assert.deepEqual(more, { "a/b": "c1" });
  foldReleases(acc, { data: { r0: page([node("v1.1.0", "2026-04-01T00:00:00Z")]) } }, ["a/b"]);
  assert.deepEqual(sortedReleases(acc), { "a/b": { tag: "v1.2.0", published: "2026-05-06", count: 2 } });
  assert.match(
    releasesGraphql(repos, { "a/c": "x" }),
    /r1: repository\(owner: "a", name: "c"\) \{ releases\(first: 100, after: "x"/,
  );
  assert.throws(() => foldReleases({}, {}, repos), /no data/);
  assert.throws(
    () => foldReleases({}, { data: { r0: page([{ tagName: "v1", isDraft: false, isPrerelease: false }]) } }, ["a/b"]),
    /missing a field/,
  );
});

test("the CV's pull request count is the sum of every upstream entry's PRs", () => {
  assert.equal(mergedPrCount, upstream.flatMap((project) => project.prs).length);
  const stamped = `a (${mergedPrCount} merged pull requests in all).`;
  assert.equal(stampPrCount("a (3 pull requests in all)."), stamped);
  assert.equal(stampPrCount("a (50 merged pull requests in all, counted 19 November 2026)."), stamped);
  assert.throws(() => stampPrCount("no count"), /no '\(N merged pull requests in all\)'/);
});
