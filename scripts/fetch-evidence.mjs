// Refreshes src/data/upstream.json (`pnpm fetch:evidence`): my merged PRs in other people's repos, from one
// GitHub search, and the latest release and release count of each project repo, without drafts and pre-releases
// (needs GITHUB_TOKEN). If the fetch fails, the script prints a ::warning::, keeps the file as it is and exits 0, so a failed fetch never fails the refresh workflow or the build.

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import {
  foldReleases,
  parseUpstream,
  releasesGraphql,
  sortedReleases,
  upstreamGraphql,
  upstreamQuery,
  withAsOf,
} from "./evidence.mjs";
import { readCards } from "./projectCards.mjs";

// EVIDENCE_OUT is for the tests.
const out = process.env.EVIDENCE_OUT || resolve(import.meta.dirname, "../src/data/upstream.json");
const url = "https://api.github.com/graphql";

try {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is not set (GitHub's GraphQL search needs one)");
  const post = async (payload) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload),
      // A hung request would hold the job until its 10-minute timeout.
      signal: AbortSignal.timeout(30_000),
    }).catch((err) => {
      throw new Error(`POST ${url} failed: ${err.message}`);
    });
    if (!res.ok) throw new Error(`POST ${url} returned ${res.status}`);
    const body = await res.json();
    if (body.errors) throw new Error(`GitHub query failed: ${body.errors[0]?.message}`);
    return body;
  };
  const body = await post({ query: upstreamGraphql, variables: { q: upstreamQuery } });
  const repos = (await readCards())
    .map(({ card }) => card.repo.match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?$/)?.[1])
    .filter(Boolean);
  // 100 releases a page; a repo with more is asked again from its cursor.
  const acc = {};
  let after = {};
  let todo = repos;
  while (todo.length) {
    after = foldReleases(acc, await post({ query: releasesGraphql(todo, after) }), todo);
    todo = Object.keys(after);
  }
  const releases = sortedReleases(acc);
  const previous = await readFile(out, "utf8").then(JSON.parse, () => null);
  const next = withAsOf(previous, { prs: parseUpstream(body), releases }, new Date().toISOString().slice(0, 10));
  await writeFile(out, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`fetch-evidence: wrote src/data/upstream.json (as of ${next.as_of})`);
} catch (err) {
  // ::warning:: shows as an annotation on the workflow run.
  console.log(`::warning::fetch-evidence: ${err.message}. Keeping existing src/data/upstream.json.`);
}
