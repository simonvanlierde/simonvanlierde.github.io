// The work as one graph: projects, the field's libraries and datasets, and me, with every relation
// row as an edge. Published as /data/work.json and, with the vocabulary's IRIs, /data/work.jsonld.
import { type ExternalItem, externals, type Quantity } from "./externals.ts";
import { type ProjectData, personId, provenRelations, site, validateProjectGraph } from "./projectSchema.ts";
import { NAMESPACE } from "./skos.ts";
import merged from "./upstream.json" with { type: "json" };
import { upstream } from "./upstream.ts";
import sharedContext from "./vocabulary.context.json" with { type: "json" };
import { type Kind, type Relation, relationIds, type Stage } from "./vocabulary.gen.ts";

export interface WorkNode {
  id: string;
  type: "project" | "library" | "dataset" | "person";
  name: string;
  url?: string;
  stage?: Stage;
  kind?: Kind;
  family?: string;
  category?: ProjectData["category"];
  stack?: string[];
  outside?: true;
  published_by?: string;
  license?: string;
  quantities?: Quantity[];
  /** A library with merged PRs of mine: the dates (YYYY-MM-DD) of the first and the latest merge. */
  first?: string;
  latest?: string;
}

export interface WorkEdge {
  from: string;
  to: string;
  relation: Relation;
  /** Every relation but tooling has one. */
  proof?: string;
  prs?: number[];
}

const PERSON = "person";

function mergeDates(repo: string) {
  const numbers = upstream.find((library) => library.repo === repo)?.prs ?? [];
  const dates = merged.prs
    .filter((pr) => pr.repo === repo && numbers.includes(pr.number))
    .map((pr) => pr.merged_at)
    .sort();
  return dates.length ? { first: dates[0], latest: dates[dates.length - 1] } : {};
}

export function workGraph(projects: { id: string; data: ProjectData }[]) {
  validateProjectGraph(projects);
  const nodes: WorkNode[] = [
    { id: PERSON, type: "person", name: "Simon van Lierde", url: site },
    ...projects.map(
      ({ id, data }): WorkNode => ({
        id,
        type: "project",
        name: data.title,
        url: data.repo,
        ...(data.stage ? { stage: data.stage } : {}),
        ...(data.kind ? { kind: data.kind } : {}),
        category: data.category,
        stack: data.stack,
      }),
    ),
    ...externals.map((item: ExternalItem): WorkNode => ({ ...item, ...mergeDates(item.id) })),
  ];
  if (new Set(nodes.map((node) => node.id)).size !== nodes.length) throw new Error("duplicate node id in the graph");
  const edges: WorkEdge[] = [
    ...projects.flatMap(({ id, data }) => [
      ...provenRelations.flatMap((relation) =>
        data[relation].map(
          (row): WorkEdge => ({
            from: id,
            to: row.id,
            relation,
            proof: row.proof,
            ...("pr" in row ? { prs: [row.pr] } : {}),
          }),
        ),
      ),
      ...data.tooling.map((tool): WorkEdge => ({ from: id, to: tool, relation: "tooling" })),
    ]),
    ...upstream.map(
      (library): WorkEdge => ({
        from: PERSON,
        to: library.repo,
        relation: "contributed_to",
        proof: `https://github.com/${library.repo}/pulls?q=is%3Apr+is%3Amerged+author%3Asimonvanlierde`,
        prs: library.prs,
      }),
    ),
  ];
  return { as_of: merged.as_of, nodes, edges };
}

/** The graph as JSON-LD: nodes typed with schema.org, relations as the vocabulary's properties. */
export function workJsonLd({ nodes, edges }: ReturnType<typeof workGraph>) {
  const iri = (node: WorkNode) =>
    node.type === "person" ? personId : node.type === "project" ? `${site}/#project-${node.id}` : (node.url as string);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const type = {
    person: "schema:Person",
    project: "schema:SoftwareSourceCode",
    library: "schema:SoftwareSourceCode",
    dataset: "schema:Dataset",
  };
  return {
    "@context": [
      sharedContext["@context"],
      {
        schema: "https://schema.org/",
        name: "schema:name",
        url: { "@id": "schema:url", "@type": "@id" },
        license: { "@id": "schema:license", "@type": "@id" },
        stage: { "@id": "dct:subject", "@type": "@id" },
        kind: { "@id": "dct:type", "@type": "@id" },
        ...Object.fromEntries(
          relationIds.map((relation) => [relation, { "@id": NAMESPACE + relation, "@type": "@id" }]),
        ),
      },
    ],
    "@graph": nodes.map((node) => ({
      id: iri(node),
      "@type": type[node.type],
      name: node.name,
      ...(node.url ? { url: node.url } : {}),
      ...(node.license ? { license: node.license } : {}),
      ...(node.stage ? { stage: NAMESPACE + node.stage } : {}),
      ...(node.kind ? { kind: NAMESPACE + node.kind } : {}),
      ...Object.fromEntries(
        relationIds
          .map((relation) => [
            relation,
            edges
              .filter((edge) => edge.from === node.id && edge.relation === relation)
              .map((edge) => iri(byId.get(edge.to) as WorkNode)),
          ])
          .filter(([, targets]) => targets.length),
      ),
    })),
  };
}
