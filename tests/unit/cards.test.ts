import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { promisify } from "node:util";
import { closeUp, parseSocialCard } from "../../scripts/cards.mjs";

const page = "https://simonvanlierde.com/msc-thesis-ie/";

test("reads og:image", () => {
  const html = `<meta property="og:image" content="https://example.org/og.png">
    <meta property="og:image:alt" content="A map of flows">`;
  assert.equal(parseSocialCard(html, page), "https://example.org/og.png");
});

test("ignores an og:image that is not https", () => {
  for (const url of ["http://example.org/og.png", "file:///etc/passwd", "data:image/png;base64,AA=="]) {
    assert.equal(parseSocialCard(`<meta property="og:image" content="${url}">`, page), null);
  }
});

test("resolves a relative og:image against the page", () => {
  assert.equal(parseSocialCard(`<meta property="og:image" content="./og.png" />`, page), `${page}og.png`);
});

test("reads a tag split over lines with content first", () => {
  const html = `<meta\n  content="https://example.org/shot.png"\n  property="og:image"\n/>`;
  assert.equal(parseSocialCard(html, page), "https://example.org/shot.png");
});

test("does not take og:image:width for og:image", () => {
  assert.equal(parseSocialCard(`<meta property="og:image:width" content="1200">`, page), null);
});

const card = { width: 1200, height: 630 };

test("a close-up without a focus is the card's centre at 4:3, as tall as the card", () => {
  assert.deepEqual(closeUp(card), { left: 180, top: 0, width: 840, height: 630 });
});

test("zoom narrows the close-up around its focus", () => {
  assert.deepEqual(closeUp(card, { x: 0.5, y: 0.5, zoom: 2 }), { left: 300, top: 90, width: 600, height: 450 });
});

test("a focus near an edge keeps the close-up inside the card", () => {
  assert.deepEqual(closeUp(card, { x: 1, y: 0, zoom: 2 }), { left: 600, top: 0, width: 600, height: 450 });
});

test("rounding never pushes the close-up past the card's edge", () => {
  assert.deepEqual(closeUp(card, { x: 0.5, y: 1, zoom: 1.6 }), { left: 225, top: 67, width: 750, height: 563 });
});

test("a page that lost its og:image keeps the last close-up and warns", async () => {
  const server = createServer((_req, res) => res.end("<title>No card</title>"));
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const { port } = server.address() as { port: number };
  const folder = await mkdtemp(join(tmpdir(), "cards-"));
  const [index, image] = [join(folder, "src/data/cardImages.json"), join(folder, "src/assets/cards/had.png")];
  const cards = join(folder, "cards.json");
  const demo = { demo: `http://127.0.0.1:${port}/`, featured: true };
  const last = { had: { file: "had.png", source: "https://example.org/og.png", fetched_at: "2026-01-05" } };
  await mkdir(join(folder, "src/data"), { recursive: true });
  await mkdir(join(folder, "src/assets/cards"), { recursive: true });
  await writeFile(index, JSON.stringify(last));
  await writeFile(image, "last good image");
  await writeFile(
    cards,
    JSON.stringify([
      { id: "had", card: demo },
      { id: "never", card: demo },
    ]),
  );
  try {
    const { stdout } = await promisify(execFile)("node", ["scripts/fetch-cards.mjs"], {
      cwd: resolve(import.meta.dirname, "../.."),
      env: { ...process.env, METADATA_ROOT: folder, METADATA_CARDS: cards },
    });
    assert.match(stdout, /^::warning::fetch-cards: had: .* has no https og:image/m);
    assert.doesNotMatch(stdout, /never:/);
    assert.deepEqual(JSON.parse(await readFile(index, "utf8")), last);
    assert.equal(await readFile(image, "utf8"), "last good image");
  } finally {
    server.close();
  }
});
