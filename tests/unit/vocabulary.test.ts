import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Parser } from "n3";
import { NAMESPACE, skosTurtle } from "../../src/data/skos.ts";
import sharedContext from "../../src/data/vocabulary.context.json" with { type: "json" };
import { GENERATED_FILE, readVocabulary, renderGenerated } from "../../src/data/vocabulary.ts";

const vocabulary = readVocabulary();
const entries = [...vocabulary.concepts, ...vocabulary.properties];
const byId = new Map(entries.map((entry) => [entry.id, entry]));
const SKOS = "http://www.w3.org/2004/02/skos/core#";

test("vocabulary.gen.ts matches vocabulary.yaml; run `pnpm gen:vocab` after editing it", () => {
  assert.equal(readFileSync(GENERATED_FILE, "utf8"), renderGenerated(vocabulary));
});

test("ids are unique across schemes, concepts and properties, and no id is a context term", () => {
  const ids = [...vocabulary.schemes, ...entries].map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(!(id in sharedContext["@context"]), id);
  for (const concept of vocabulary.concepts) assert.match(concept.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("schemes, broader, related and replacedBy resolve to live terms", () => {
  const schemes = new Set(vocabulary.schemes.map((scheme) => scheme.id));
  for (const entry of entries) {
    assert.ok(schemes.has(entry.scheme), `${entry.id}: scheme ${entry.scheme}`);
    assert.ok(!entry.replacedBy || entry.deprecated, `${entry.id} has replacedBy but is live`);
    for (const id of [
      ...(entry.broader ?? []),
      ...(entry.related ?? []),
      ...(entry.replacedBy ? [entry.replacedBy] : []),
    ]) {
      assert.ok(byId.has(id), `${entry.id} → ${id}`);
      assert.ok(!byId.get(id)?.deprecated, `${entry.id} → ${id} is retired`);
    }
  }
});

test("vocabulary.context.json is the shared SKOS context: no base and no site values", () => {
  const text = JSON.stringify(sharedContext);
  assert.ok(!("@base" in sharedContext["@context"]) && !("@vocab" in sharedContext["@context"]));
  assert.ok(!text.includes("simonvanlierde"));
});

test("the Turtle parses and gives each term a hash IRI with its label, scheme and matches", async () => {
  const quads = new Parser().parse(await skosTurtle(vocabulary));
  const objects = (subject: string, predicate: string) =>
    quads
      .filter((q: { subject: { value: string } }) => q.subject.value === NAMESPACE + subject)
      .filter((q: { predicate: { value: string } }) => q.predicate.value === predicate)
      .map((q: { object: { value: string } }) => q.object.value);
  for (const entry of entries) {
    assert.deepEqual(objects(entry.id, `${SKOS}prefLabel`), [entry.prefLabel]);
    assert.deepEqual(objects(entry.id, `${SKOS}inScheme`), [NAMESPACE + entry.scheme]);
  }
  assert.deepEqual(objects("builds_on", `${SKOS}exactMatch`), ["https://schema.org/softwareRequirements"]);
  assert.deepEqual(objects("benchmarks", `${SKOS}related`), [`${NAMESPACE}checked_against`]);
  assert.ok(objects("stage", `${SKOS}hasTopConcept`).includes(`${NAMESPACE}collect`));
  assert.ok(!quads.some((q: { predicate: { value: string } }) => q.predicate.value.includes("reserved")));
});
