// Fills the home figure's MapInput from the site's own graph: the same projects, relations and
// merged PRs that produce /data/work.json. Nothing here is typed by hand but the grouping rules.
import { libraryFamilies } from "./externals.ts";
import type { ProjectData } from "./projectSchema.ts";
import type { MapInput, MapLib, MapProject } from "./systemModel.ts";
import merged from "./upstream.json" with { type: "json" };
import { upstream } from "./upstream.ts";
import { readVocabulary } from "./vocabulary.ts";
import { workGraph } from "./workGraph.ts";

/** A Brightway library reads "Brightway (bw2calc)" in the PR list; the family column already says Brightway. */
const libraryName = (name: string) => name.replace(/^Brightway \((.*)\)$/, "$1");

export function systemInput(entries: { id: string; data: ProjectData }[]): MapInput {
  const graph = workGraph(entries);
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const vocab = readVocabulary();
  const concepts = (scheme: string) => vocab.concepts.filter((c) => c.scheme === scheme && !c.deprecated);

  const staged = entries
    .filter((e) => e.data.stage)
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  const stages = concepts("stage").map((c, i) => ({ id: c.id, label: c.prefLabel, n: i + 1 }));
  const projects: MapProject[] = stages.flatMap((s) =>
    staged
      .filter((e) => e.data.stage === s.id)
      .map(({ id, data }): MapProject => {
        const rel = (merged.releases as Record<string, { tag: string; published: string; count: number }>)[
          data.repo.replace("https://github.com/", "")
        ];
        return {
          id,
          name: data.title,
          stage: s.id,
          kind: data.kind as string,
          line: data.line ?? data.artefact,
          url: data.repo,
          ...(data.demo ? { demo: data.demo } : {}),
          ...(rel ? { version: rel.tag, released: rel.published, releases: rel.count } : {}),
          ...(data.first_release ? { firstRelease: data.first_release } : {}),
          ...(data.language ? { language: data.language } : {}),
        };
      }),
  );
  const inMap = new Set(projects.map((p) => p.id));

  const via = new Map<string, string>(); // `${repo}#${pr}` -> project
  for (const e of graph.edges)
    if (e.relation === "contributed_to" && inMap.has(e.from))
      for (const n of e.prs ?? []) via.set(`${e.to}#${n}`, e.from);
  const libs: MapLib[] = graph.nodes
    .filter((n) => n.type === "library" && !n.outside)
    .map((n) => {
      const numbers = upstream.find((u) => u.repo === n.id)?.prs ?? [];
      const prs = merged.prs
        .filter((p) => p.repo === n.id && numbers.includes(p.number))
        .sort((a, b) => a.merged_at.localeCompare(b.merged_at) || a.number - b.number)
        .map((p) => ({
          n: p.number,
          t: p.title,
          d: p.merged_at,
          u: p.url,
          ...(via.has(`${n.id}#${p.number}`) ? { via: via.get(`${n.id}#${p.number}`) as string } : {}),
        }));
      if (prs.length !== numbers.length)
        throw new Error(`${n.id}: upstream.json lacks a merged PR the site lists; run pnpm fetch:evidence`);
      return {
        id: n.id,
        name: libraryName(n.name),
        family: n.family as string,
        stage: n.stage as string,
        url: n.url as string,
        prs,
      };
    });

  const reads = graph.edges.filter((e) => e.relation === "reads" && inMap.has(e.from));
  const dsets = graph.nodes
    .filter((n) => n.type === "dataset")
    .map((n) => {
      const proj = n.published_by ?? reads.find((e) => e.to === n.id)?.from;
      if (!proj || !inMap.has(proj)) throw new Error(`dataset ${n.id} has no project in the figure`);
      return {
        id: n.id,
        name: n.name,
        role: n.published_by ? ("pub" as const) : ("read" as const),
        proj,
        stage: n.stage as string,
        url: n.url,
      };
    });
  const outsideLibs = graph.nodes.filter((n) => n.type === "library" && n.outside);
  return {
    asOf: merged.as_of,
    stages,
    kinds: concepts("kind").map((c) => ({ id: c.id, label: c.prefLabel, short: c.short ?? c.prefLabel })),
    projects,
    libs,
    families: [...libraryFamilies],
    dsets,
    checks: graph.edges
      .filter(
        (e) =>
          (e.relation === "checked_against" || e.relation === "benchmarks") &&
          inMap.has(e.from) &&
          byId.get(e.to)?.type === "library" &&
          !byId.get(e.to)?.outside,
      )
      .map((e) => ({ from: e.from, to: e.to })),
    reads: reads.filter((e) => inMap.has(e.to)).map((e) => ({ from: e.from, to: e.to })),
    personal: entries.filter((e) => e.data.category === "personal").length,
    outside: {
      prs: outsideLibs.reduce((s, n) => s + (upstream.find((u) => u.repo === n.id)?.prs.length ?? 0), 0),
      libs: outsideLibs.length,
    },
  };
}
