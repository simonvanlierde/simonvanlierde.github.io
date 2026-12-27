import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { parse } from "yaml";
import { citationNode, DOI_URL, figureText, type ProjectCard, projectNodes } from "../../src/data/projectSchema.ts";

const dir = resolve(import.meta.dirname, "../../src/content/projects");

// The content collection's defaults (tags, links) applied by hand: astro:content
// is not available outside Astro.
const cards: ProjectCard[] = readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const data = parse(readFileSync(join(dir, f), "utf8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "");
    return { id: f.replace(/\.md$/, ""), data: { tags: [], links: [], ...data } };
  });

const nodes = projectNodes(cards, true) as Record<string, unknown>[];
const ofType = (type: string) => nodes.filter((n) => n["@type"] === type);

test("there are cards to check", () => {
  assert.ok(cards.length > 0);
});

test("every card yields a SoftwareSourceCode node with name, description and codeRepository", () => {
  for (const card of cards) {
    const node = ofType("SoftwareSourceCode").find(
      (n) => n["@id"] === `https://simonvanlierde.com/#project-${card.id}`,
    );
    assert.ok(node, `${card.id} has no SoftwareSourceCode node`);
    assert.equal(node.name, card.data.title);
    assert.equal(node.codeRepository, card.data.repo);
    assert.ok(node.author);
  }
  assert.equal(ofType("SoftwareSourceCode").length, cards.length);
});

test("a card's description has its figures filled in", () => {
  const jsonvet = nodes.find((n) => n["@id"] === "https://simonvanlierde.com/#project-jsonvet");
  assert.equal(
    jsonvet?.description,
    "I built jsonvet to find errors and repeated keys in JSON files and point at their exact line and column. It began as my fork of check-json5, Ben Mares's Python tool, and I rewrote it in Rust. On most of its benchmarks it runs 6 to 42 times faster than check-json5, and 2,149 times faster in the best case, a 1.8 MB JSON5 file (JSON5 is a looser JSON that allows comments).",
  );
});

test("only cards with a dataset link yield a Dataset, with name, description, url and license", () => {
  const withDataset = cards.filter((c) => c.data.links.some((l) => /dataset/i.test(l.label)));
  assert.ok(withDataset.length > 0, "no card links a dataset any more: the Dataset path is untested");
  const datasets = ofType("Dataset");
  assert.equal(datasets.length, withDataset.length);
  // A fixed card, so a wrong label pattern cannot pass by agreeing with itself.
  assert.ok(datasets.some((n) => n["@id"] === "https://simonvanlierde.com/#dataset-msc-thesis-ie"));
  for (const node of datasets) {
    for (const key of ["name", "description", "url", "license"]) assert.ok(node[key], `Dataset lacks ${key}`);
  }
});

test("a dataset link without a license fails", () => {
  const card = {
    id: "x",
    data: {
      title: "x",
      description: "x",
      repo: "https://x.test",
      tags: [],
      links: [{ label: "dataset", url: "https://x.test" }],
    },
  };
  assert.throws(() => projectNodes([card], true), /x: the "dataset" link has no license/);
});

test("node ids are unique and the output serialises", () => {
  const ids = nodes.map((n) => n["@id"]);
  assert.equal(new Set(ids).size, ids.length);
  JSON.parse(JSON.stringify(nodes));
});

test("programming languages leave keywords for programmingLanguage", () => {
  const jsonvet = nodes.find((n) => n["@id"] === "https://simonvanlierde.com/#project-jsonvet");
  assert.deepEqual(jsonvet?.programmingLanguage, ["Rust"]);
  assert.deepEqual(jsonvet?.keywords, ["pre-commit", "PyPI", "fuzzing"]);
  for (const node of ofType("SoftwareSourceCode")) {
    for (const lang of ["Python", "Rust", "TypeScript", "bash"]) {
      assert.ok(!(node.keywords as string[] | undefined)?.includes(lang), `${node["@id"]} keeps ${lang} as a keyword`);
    }
  }
});

// What ProjectMetadata.astro shows from citesync's node; the card supplies the rest.
const facts = ["version", "datePublished", "identifier", "license"];
const cardFields = [
  "@type",
  "@id",
  "name",
  "description",
  "codeRepository",
  "author",
  "url",
  "programmingLanguage",
  "keywords",
];

for (const card of cards) {
  test(`${card.id}: the node is citesync's where it exists, cut to what the page shows, under the card's fields`, () => {
    const file = `public/citations/${card.id}/citation.jsonld`;
    const citesync = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    for (const [withFacts, shown] of [
      [true, [...cardFields, ...facts]],
      [false, cardFields],
    ] as const) {
      // Serialised as the page emits it, so an undefined field counts as absent.
      const [node] = JSON.parse(JSON.stringify(projectNodes([card], withFacts)));
      assert.deepEqual(
        Object.keys(node).filter((key) => !shown.includes(key)),
        [],
        "a field the page does not show",
      );
      assert.equal(node["@type"], citesync["@type"] ?? "SoftwareSourceCode");
      assert.equal(node.name, card.data.title);
      assert.equal(node.description, figureText(card.data.description, card.data.figures));
      assert.equal(node.codeRepository, card.data.repo);
      assert.deepEqual(node.author, { "@id": "https://simonvanlierde.com/#person" });
      for (const keyword of node.keywords ?? []) assert.ok(card.data.tags.includes(keyword), keyword);
      for (const fact of facts) {
        // Only the first DOI is kept: the page labels the link "DOI".
        const kept =
          fact === "identifier"
            ? [citesync.identifier ?? []].flat().find((entry: unknown) => DOI_URL.test(String(entry)))
            : citesync[fact];
        assert.deepEqual(node[fact], withFacts ? kept : undefined, fact);
      }
    }
  });
}

/** citationNode on a citation.jsonld holding `node`, read from a scratch folder. */
function readCitation(node: object) {
  const root = process.cwd();
  const scratch = mkdtempSync(join(tmpdir(), "citation-node-"));
  try {
    process.chdir(scratch);
    mkdirSync("public/citations/x", { recursive: true });
    writeFileSync("public/citations/x/citation.jsonld", JSON.stringify(node));
    return citationNode("x");
  } finally {
    process.chdir(root);
    rmSync(scratch, { recursive: true, force: true });
  }
}
const software = { "@context": "https://schema.org", "@type": "SoftwareSourceCode" };

test("a citation.jsonld that is not a schema.org software node fails the build", () => {
  for (const node of [
    { "@type": "SoftwareSourceCode" },
    { ...software, "@type": "Dataset" },
    { ...software, license: "javascript:alert(1)" },
    ...["yesterday", "2026-02-30", "2025-02-29", "2026-13", "2026-1", "2026-02-30T10:00:00Z"].map((datePublished) => ({
      ...software,
      datePublished,
    })),
  ])
    assert.throws(() => readCitation(node), /public\/citations\/x\/citation.jsonld is not a schema.org software node/);
});

test("a release date may be a year, a month, a day or a timestamp", () => {
  for (const datePublished of ["2026", "2026-11", "2024-02-29", "2026-11-12T23:00:00-01:00"])
    assert.equal(readCitation({ ...software, datePublished })?.datePublished, datePublished);
});

const doi = "https://doi.org/10.5281/zenodo.21213659";
for (const [identifier, kept] of [
  ["https://example.org/project", undefined],
  [doi, doi],
  [["https://example.org/project", doi, "https://doi.org/10.5281/zenodo.1"], doi],
  [["https://example.org/project", "swh:1:dir:abc"], undefined],
  [{ "@type": "PropertyValue", value: doi }, undefined],
] as const) {
  test(`identifier ${JSON.stringify(identifier)} keeps ${kept ?? "nothing"}`, () => {
    const node = readCitation({ ...software, identifier });
    assert.equal(node?.identifier, kept);
    assert.equal(node && "identifier" in node, kept !== undefined);
  });
}
