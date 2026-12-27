import assert from "node:assert/strict";
import { test } from "node:test";
import { archiveDated, indexDated, participants } from "../../src/data/figures.ts";
import { figureParts, figureText, storyHtml } from "../../src/data/projectSchema.ts";
import { sourceRecord } from "../../src/data/provenance.ts";

const rooms = { value: "200", source: "https://example.org/capacity", as_of: "2026-10-21" };

test("placeholders become figures, text around them stays", () => {
  assert.deepEqual(figureParts("holds {rooms} rooms", { rooms }), ["holds ", rooms, " rooms"]);
  assert.equal(figureText("{rooms} rooms, {rooms} again", { rooms }), "200 rooms, 200 again");
  assert.deepEqual(figureParts("no numbers"), ["no numbers"]);
});

test("a placeholder without a figure fails", () => {
  assert.throws(() => figureParts("holds {room} rooms", { rooms }), /\{room\}/);
});

test("a figure the text never uses fails", () => {
  assert.throws(() => figureParts("holds 200 rooms", { rooms }), /rooms/);
});

test("a stray brace fails", () => {
  assert.throws(() => figureParts("holds {rooms rooms", { rooms }), /stray brace in "holds \{rooms rooms"/);
});

test("a placeholder named like an Object property is not a figure", () => {
  assert.throws(() => figureParts("{constructor}"), /\{constructor\}/);
});

test("the index is dated by its newest input, a card figure included", () => {
  const card = (as_of: string) => ({ data: { figures: { n: { value: "1", source: "https://example.org", as_of } } } });
  assert.equal(indexDated("2026-10-29", "2026-10-26", [card("2026-11-01"), card("2026-10-01")]), "2026-11-01");
  assert.equal(indexDated(undefined, "2026-10-26", [{ data: {} }]), "2026-10-26");
  assert.equal(indexDated(undefined, "2000-01-01", []), participants.as_of);
});

test("story placeholders become figure spans, and code braces pass through", () => {
  const html = "<p>holds {rooms} rooms, <code>{a:1}</code></p>";
  assert.equal(
    storyHtml(html, { rooms }),
    '<p>holds <span data-source="https://example.org/capacity" data-as-of="2026-10-21">200</span> rooms, <code>{a:1}</code></p>',
  );
  assert.equal(storyHtml("<p>no numbers</p>"), "<p>no numbers</p>");
  const quoted = '<p><code>{rooms}</code> <a title="{rooms}">x</a></p><pre class="x"><span>{rooms}</span></pre>';
  assert.equal(storyHtml(quoted), quoted);
  // An empty story still fails on figures it was given.
  assert.throws(() => storyHtml("", { rooms }), /rooms/);
  assert.throws(() => storyHtml("<p>{room}</p>", { rooms }), /\{room\}/);
  assert.throws(() => storyHtml("<p>200</p>", { rooms }), /rooms/);
  assert.throws(() => storyHtml("<p>{constructor}</p>"), /\{constructor\}/);
});

test("the archive is dated by its newest input: the CV, a card figure or a metadata download", () => {
  const card = (as_of: string, repo = "https://github.com/example/no-metadata") => ({
    data: { repo, figures: { n: { value: "1", source: "https://example.org", as_of } } },
  });
  assert.equal(archiveDated("2026-10-29", [card("2026-11-01"), card("2026-10-01")]), "2026-11-01");
  assert.equal(archiveDated("2026-11-16", [card("2026-11-01")]), "2026-11-16");
  const retrieved = sourceRecord("codemeta-citesync")?.retrieved_at?.slice(0, 10);
  assert.ok(retrieved);
  assert.equal(
    archiveDated("2000-01-01", [card("2000-01-02", "https://github.com/simonvanlierde/citesync")]),
    retrieved,
  );
});
