import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { ProjectSchema, validateProjectGraph } from "../../src/data/projectSchema.ts";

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

test("project schema requires a layer and thread and rejects unknown fields", () => {
  assert.ok(ProjectSchema.safeParse(minimal()).success);
  for (const change of [
    { layer: undefined },
    { threads: [] },
    { threads: ["unknown"] },
    { uses: [] },
    { cluster: "apps" },
  ]) {
    assert.ok(!ProjectSchema.safeParse({ ...minimal(), ...change }).success);
  }
  assert.ok(
    !ProjectSchema.safeParse({
      ...minimal(),
      extracts: [
        { reservoir: "products", stock: 93, unit: "products", source: "https://example.org", as_of: "yesterday" },
      ],
    }).success,
  );
});

test("dependencies resolve against cards and upstream libraries and reject cycles", () => {
  validateProjectGraph([card("app", { builds_on: [row("library"), row("IndEcol/pymrio")] }), card("library")]);
  for (const [field, entry] of [
    ["builds_on", row("missing")],
    ["tooling", "missing"],
    ["fixes", "missing"],
  ] as const) {
    assert.throws(() => validateProjectGraph([card("app", { [field]: [entry] })]), /app.*missing/);
  }
  assert.throws(() => validateProjectGraph([card("app", { builds_on: [row("app")] })]), /app.*itself/);
  assert.throws(
    () =>
      validateProjectGraph([
        card("a", { builds_on: [row("b")] }),
        card("b", { builds_on: [row("c")] }),
        card("c", { builds_on: [row("a")] }),
      ]),
    /cycle.*a.*b.*c.*a/,
  );
  assert.throws(() => validateProjectGraph([card("a", { tooling: ["b", "b"] }), card("b")]), /a.*b.*twice/);
  assert.throws(() => validateProjectGraph([card("a", { fixes: ["b"] }), card("b")]), /a.*fixes.*b/);
});

test("all published cards satisfy the confirmed graph and preserve dataset licensing", () => {
  const dir = resolve(import.meta.dirname, "../../src/content/projects");
  const cards = readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => ({
      id: name.slice(0, -3),
      data: ProjectSchema.parse(parse(readFileSync(resolve(dir, name), "utf8").split(/^---$/m)[1])),
    }));
  validateProjectGraph(cards);
  const data = (id: string) => {
    const entry = cards.find((candidate) => candidate.id === id);
    assert.ok(entry, id);
    return entry.data;
  };
  const noLanguage = cards.filter((card) => card.data.stage && !card.data.language).map((card) => card.id);
  assert.deepEqual(noLanguage, [], "every research project needs a language");
  assert.deepEqual(
    data("r9lab").builds_on.map((entry) => entry.id),
    ["sabuhish/fastapi-mail"],
  );
  assert.ok(data("r9lab").tooling.includes("monitoring"));
  assert.deepEqual(data("msc-thesis-ie").builds_on, []);
  assert.deepEqual(data("io-notebook").builds_on, []);
  assert.deepEqual(data("ramascene-explorer").serves, ["researchers"]);
  assert.deepEqual(data("brightway-benchmarks").serves, ["builders", "researchers"]);
  assert.equal(
    data("msc-thesis-ie").links.find((link) => /dataset/i.test(link.label))?.license,
    "https://spdx.org/licenses/CC-BY-4.0.html",
  );
});
