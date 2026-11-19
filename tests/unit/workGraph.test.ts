import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import jsonld from "jsonld";
import { parse } from "yaml";
import { externals, outsideRepos } from "../../src/data/externals.ts";
import { ProjectSchema, provenRelations, validateProjectGraph } from "../../src/data/projectSchema.ts";
import { NAMESPACE } from "../../src/data/skos.ts";
import { stackNames } from "../../src/data/stack.ts";
import { upstream } from "../../src/data/upstream.ts";
import { readVocabulary } from "../../src/data/vocabulary.ts";
import { workGraph, workJsonLd } from "../../src/data/workGraph.ts";

const dir = resolve(import.meta.dirname, "../../src/content/projects");
const cards = readdirSync(dir)
  .filter((name) => name.endsWith(".md"))
  .map((name) => ({
    id: name.slice(0, -3),
    data: ProjectSchema.parse(parse(readFileSync(resolve(dir, name), "utf8").split(/^---$/m)[1])),
  }));
const minimal = () => ({
  title: "Example",
  description: "A research tool.",
  repo: "https://example.org/code",
  artefact: "tool",
  stage: "collect",
  kind: "tool",
  layer: "software",
  threads: ["built-to-scale-and-last"],
});
const card = (id: string, data = {}) => ({ id, data: ProjectSchema.parse({ ...minimal(), ...data }) });
const row = (id: string) => ({ id, proof: "https://example.org/proof" });

test("a relation row needs a proof: a URL, a path with a line, or a dated statement", () => {
  for (const field of ["builds_on", "reads", "checked_against", "benchmarks"]) {
    assert.ok(!ProjectSchema.safeParse({ ...minimal(), [field]: [{ id: "IndEcol/pymrio" }] }).success, field);
    assert.ok(!ProjectSchema.safeParse({ ...minimal(), [field]: [{ id: "x", proof: "trust me" }] }).success, field);
  }
  assert.ok(!ProjectSchema.safeParse({ ...minimal(), contributed_to: [{ id: "codemeta/codemeta", pr: 505 }] }).success);
  for (const proof of ["https://example.org/a#L3", "pyproject.toml:12-15", "author's statement, 2026-11-19"])
    assert.ok(ProjectSchema.safeParse({ ...minimal(), reads: [{ id: "x", proof }] }).success, proof);
});

test("every relation target resolves to a project or an external item", () => {
  validateProjectGraph(cards);
  for (const field of provenRelations) {
    const target = field === "contributed_to" ? { ...row("missing"), pr: 1 } : row("missing");
    assert.throws(() => validateProjectGraph([card("app", { [field]: [target] })]), /app.*missing/, field);
  }
  validateProjectGraph([card("app", { reads: [row("bag")], benchmarks: [row("brightway-lca/bw_processing")] })]);
  assert.throws(
    () => validateProjectGraph([card("app", { contributed_to: [{ ...row("codemeta/codemeta"), pr: 1 }] })]),
    /codemeta\/codemeta#1/,
  );
});

test("builds_on is acyclic", () => {
  assert.throws(
    () =>
      validateProjectGraph([
        card("a", { builds_on: [row("b")] }),
        card("b", { builds_on: [row("c")] }),
        card("c", { builds_on: [row("a")] }),
      ]),
    /cycle.*a.*b.*c.*a/,
  );
});

test("research projects have a stage and a kind, and personal projects have neither", () => {
  for (const { id, data } of cards) {
    const personal = data.category === "personal";
    assert.equal(data.stage === undefined, personal, `${id} stage`);
    assert.equal(data.kind === undefined, personal, `${id} kind`);
  }
  assert.ok(!ProjectSchema.safeParse({ ...minimal(), stage: undefined }).success);
  assert.ok(!ProjectSchema.safeParse({ ...minimal(), kind: undefined }).success);
  assert.ok(!ProjectSchema.safeParse({ ...minimal(), category: "personal" }).success);
  assert.ok(ProjectSchema.safeParse({ ...minimal(), category: "personal", stage: undefined, kind: undefined }).success);
});

test("work.json has one node per project, external item and the person", () => {
  const { nodes, edges } = workGraph(cards);
  const count = (type: string) => nodes.filter((node) => node.type === type).length;
  assert.equal(count("project"), cards.length);
  assert.equal(count("library"), externals.filter((item) => item.type === "library").length);
  assert.equal(count("dataset"), externals.filter((item) => item.type === "dataset").length);
  assert.equal(count("person"), 1);
  assert.equal(nodes.length, cards.length + externals.length + 1);
  const ids = new Set(nodes.map((node) => node.id));
  for (const edge of edges) assert.ok(ids.has(edge.from) && ids.has(edge.to), `${edge.from} → ${edge.to}`);
  for (const edge of edges.filter((entry) => entry.relation !== "tooling")) assert.ok(edge.proof, edge.to);
  const rows = cards.reduce(
    (sum, { data }) => sum + data.tooling.length + provenRelations.reduce((n, field) => n + data[field].length, 0),
    0,
  );
  assert.equal(edges.length, rows + upstream.length);
});

test("every upstream library is an external item with a stage, or one of the four outside the stages", () => {
  const byId = new Map(externals.map((item) => [item.id, item]));
  assert.equal(outsideRepos.size, 4);
  for (const library of upstream) {
    const item = byId.get(library.repo);
    assert.ok(item, library.repo);
    assert.equal(item.outside === true, outsideRepos.has(library.repo), library.repo);
    assert.equal(item.stage === undefined, outsideRepos.has(library.repo), library.repo);
    assert.deepEqual(
      item.quantities.map((q) => q.value),
      [library.prs.length],
    );
  }
});

test("every node but the person, the outside libraries and the personal projects has a stage the vocabulary defines", () => {
  const stages = new Set(
    readVocabulary()
      .concepts.filter((term) => term.scheme === "stage")
      .map((term) => term.id),
  );
  for (const node of workGraph(cards).nodes) {
    if (node.type === "person" || node.outside || node.category === "personal") continue;
    assert.ok(node.stage && stages.has(node.stage), `${node.id} has no valid stage`);
  }
});

test("a library with merged pull requests carries its first and latest merge date", () => {
  const nodes = new Map(workGraph(cards).nodes.map((node) => [node.id, node]));
  for (const library of upstream) {
    const { first, latest } = nodes.get(library.repo) ?? {};
    assert.match(first ?? "", /^\d{4}-\d{2}-\d{2}$/, library.repo);
    assert.ok(latest && first && latest >= first, library.repo);
  }
});

test("every vocabulary term and stack name is used by the data, or the term is reserved", () => {
  const { concepts, properties } = readVocabulary();
  const { nodes, edges } = workGraph(cards);
  const used = new Set([...nodes.flatMap((node) => [node.stage, node.kind]), ...edges.map((edge) => edge.relation)]);
  for (const term of [...concepts, ...properties])
    assert.ok(used.has(term.id as never) || term.reserved || term.deprecated, `${term.id} is unused`);
  const stacks = new Set(cards.flatMap(({ data }) => data.stack));
  for (const name of stackNames) assert.ok(stacks.has(name), `${name} is in no project's stack`);
});

test("work.jsonld states the relations with the vocabulary's IRIs", async () => {
  const graph = workGraph([card("app", { reads: [row("bag")], builds_on: [row("IndEcol/pymrio")] })]);
  const expanded = await jsonld.expand(workJsonLd(graph));
  const app = expanded.find((node: { "@id": string }) => node["@id"] === "https://simonvanlierde.com/#project-app");
  assert.deepEqual(app[`${NAMESPACE}reads`], [{ "@id": "https://api.pdok.nl/kadaster/bag/ogc/v2" }]);
  assert.deepEqual(app[`${NAMESPACE}builds_on`], [{ "@id": "https://github.com/IndEcol/pymrio" }]);
  assert.deepEqual(app["http://purl.org/dc/terms/subject"], [{ "@id": `${NAMESPACE}collect` }]);
});
