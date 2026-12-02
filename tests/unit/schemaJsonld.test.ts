import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSchemaJsonld } from "../../scripts/codemeta.mjs";
import codemeta from "../../src/data/codemeta.json" with { type: "json" };
import { type ProjectCard, type ProjectMetadata, projectNodes } from "../../src/data/projectSchema.ts";

const card = (id: string, repo: string): ProjectCard => ({
  id,
  data: { title: `Card ${id}`, description: "Card text.", repo, tags: ["Python", "tag"], links: [] },
});
const code = (id: string, repo: string) =>
  projectNodes([card(id, repo)]).find((n) => n["@type"] === "SoftwareSourceCode") as Record<string, unknown>;
// The weekly refresh rewrites codemeta.json, so expect what it holds now.
const entries = Object.entries(codemeta as Record<string, ProjectMetadata>);

test("a repository's schema.jsonld adds its fields; the site keeps id, card text, tags and the person link", () => {
  const entry = entries.find(([, m]) => m.jsonld);
  assert.ok(entry, "no snapshot entry has a schema.jsonld");
  const [repo, metadata] = entry;
  const node = code("with-schema", repo);
  for (const [key, value] of Object.entries(metadata.jsonld ?? {})) assert.deepEqual(node[key], value, key);
  assert.equal(node.version, metadata.version);
  assert.deepEqual(node.keywords, ["tag"]);
  assert.equal(node["@id"], "https://simonvanlierde.com/#project-with-schema");
  assert.equal(node.name, "Card with-schema");
  assert.equal(node.description, "Card text.");
  assert.deepEqual(node.author, { "@id": "https://simonvanlierde.com/#person" });
});

test("a repository without schema.jsonld keeps the codemeta mapping", () => {
  const entry = entries.find(([, m]) => !m.jsonld);
  assert.ok(entry, "every snapshot entry has a schema.jsonld");
  const [repo, metadata] = entry;
  const node = code("without-schema", repo);
  assert.equal(node.datePublished, undefined);
  assert.equal(node.version, metadata.version);
  assert.deepEqual(node.programmingLanguage, ["Python"]);
});

const ok = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  "@id": "https://example.org/",
  name: "X",
  description: "Y",
  version: "1.0.0",
  keywords: ["a"],
  author: [{ "@type": "Person", name: "Sam Lee" }],
  datePublished: "2026-11-16",
};
const person = { "@type": "Person", name: "Sam Lee" };
for (const [label, raw] of [
  ["not an object", []],
  ["foreign context", { ...ok, "@context": "https://w3id.org/codemeta/3.0" }],
  ["other type", { ...ok, "@type": "Dataset" }],
  ["a graph", { ...ok, "@graph": [] }],
  ["a reverse property", { ...ok, "@reverse": { author: person } }],
  ["a node naming the site person", { ...ok, contributor: { ...person, "@id": "https://simonvanlierde.com/#person" } }],
  ["a node with a relative id", { ...ok, author: [{ ...person, "@id": "#person" }] }],
  ["a nested context", { ...ok, contributor: { ...person, "@context": "https://evil.example/" } }],
  ["a nested include", { ...ok, funder: { "@included": [person] } }],
  ["a script URL", { ...ok, contributor: { ...person, "@id": "javascript:alert(1)" } }],
  ["an unnamed contributor", { ...ok, contributor: { "@type": "Person" } }],
  ["a bad date", { ...ok, datePublished: "16 November 2026" }],
] as const) {
  test(`schema.jsonld with ${label} is rejected`, () => {
    assert.throws(() => parseSchemaJsonld(raw));
  });
}

test("a valid schema.jsonld keeps only the fields the site does not set", () => {
  const contributor = { "@type": "Person", "@id": "https://orcid.org/0000-0002-1825-0097", name: "Sam Lee" };
  assert.deepEqual(parseSchemaJsonld({ ...ok, contributor }), {
    datePublished: "2026-11-16",
    contributor: [contributor],
  });
});
