import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSchemaJsonld } from "../../scripts/codemeta.mjs";
import { type ProjectCard, projectNodes } from "../../src/data/projectSchema.ts";

const card = (id: string, repo: string): ProjectCard => ({
  id,
  data: { title: `Card ${id}`, description: "Card text.", repo, tags: ["Python", "tag"], links: [] },
});
const code = (id: string, repo: string) =>
  projectNodes([card(id, repo)]).find((n) => n["@type"] === "SoftwareSourceCode") as Record<string, unknown>;

test("a repository's schema.jsonld feeds its node; the site keeps id, card text and the person link", () => {
  const node = code("credit-matrix", "https://github.com/simonvanlierde/credit-matrix");
  assert.equal(node.datePublished, "2026-11-16");
  assert.equal(node.version, "0.13.0");
  assert.equal(node["@id"], "https://simonvanlierde.com/#project-credit-matrix");
  assert.equal(node.name, "Card credit-matrix");
  assert.equal(node.description, "Card text.");
  assert.deepEqual(node.author, { "@id": "https://simonvanlierde.com/#person" });
  assert.equal("@context" in node, false);
});

test("a repository without schema.jsonld keeps the codemeta mapping", () => {
  const node = code("sourceledger", "https://github.com/simonvanlierde/sourceledger");
  assert.equal(node.datePublished, undefined);
  assert.match(String(node.version), /^\d/);
  assert.deepEqual(node.programmingLanguage, ["Python"]);
});

const ok = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: "X",
  "@id": "https://evil.example/",
};
for (const [label, raw] of [
  ["not an object", []],
  ["foreign context", { ...ok, "@context": "https://w3id.org/codemeta/3.0" }],
  ["other type", { ...ok, "@type": "Dataset" }],
  ["a graph", { ...ok, "@graph": [] }],
] as const) {
  test(`schema.jsonld that is ${label} is rejected`, () => {
    assert.throws(() => parseSchemaJsonld(raw), /schema\.jsonld/);
  });
}

test("a valid schema.jsonld loses its context and id", () => {
  assert.deepEqual(parseSchemaJsonld(ok), { "@type": "SoftwareSourceCode", name: "X" });
});
