// Refreshes the card close-ups (`pnpm fetch:cards`): for each featured card with a demo, cuts a close-up from the
// demo page's social card (og:image) at the card's `image_focus`, writes it to src/assets/cards/<id>.png and records
// it in src/data/cardImages.json. An entry marked `"manual": true` is a hand-made close-up: it is kept as it is and
// never fetched. A card whose fetch fails, or whose page has lost its og:image, keeps its last good entry, with a
// ::warning::. A page that never had one gets no entry.

import { readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import sharp from "sharp";
import { CLOSE_UP_ASPECT, closeUp, parseSocialCard } from "./cards.mjs";
import { readJson, metadataRoot as root } from "./metadata.mjs";
import { readCards } from "./projectCards.mjs";

const assetsDir = resolve(root, "src/assets/cards");
const out = resolve(root, "src/data/cardImages.json");
// Twice the close-up's 15rem (240px) on the card, for sharp screens.
const width = 480;

const get = (url) =>
  fetch(url, { signal: AbortSignal.timeout(30_000) }).then((res) => {
    if (!res.ok) throw new Error(`GET ${url} returned ${res.status}`);
    return res;
  });

const previous = await readFile(out, "utf8").then(JSON.parse, () => ({}));
const next = {};
const today = new Date().toISOString().slice(0, 10);

// METADATA_CARDS is for the tests.
const cards = process.env.METADATA_CARDS ? await readJson(process.env.METADATA_CARDS, []) : await readCards();
for (const { id, card } of cards) {
  // A hand-made image is kept whatever the card says, so a refresh never deletes it.
  if (previous[id]?.manual) {
    next[id] = previous[id];
    continue;
  }
  if (!card.demo || !card.featured) continue;
  try {
    // Resolve against the URL after redirects: a demo without its trailing slash moves ./og.png up a level.
    const page = await get(card.demo);
    const source = parseSocialCard(await page.text(), page.url);
    if (!source && previous[id]) throw new Error(`${page.url} has no https og:image`);
    if (!source) continue;
    const image = sharp(Buffer.from(await (await get(source)).arrayBuffer()));
    const region = closeUp(await image.metadata(), card.image_focus);
    const file = `${id}.png`;
    await image
      .extract(region)
      .resize(width, Math.round(width / CLOSE_UP_ASPECT))
      .png()
      .toFile(resolve(assetsDir, file));
    if (previous[id] && previous[id].file !== file) await rm(resolve(assetsDir, previous[id].file), { force: true });
    next[id] = { file, source, fetched_at: today };
  } catch (err) {
    console.log(`::warning::fetch-cards: ${id}: ${err.message}. Keeping its last image.`);
    if (previous[id]) next[id] = previous[id];
  }
}

for (const [id, entry] of Object.entries(previous)) {
  if (!next[id]) await rm(resolve(assetsDir, entry.file), { force: true });
}
await writeFile(out, `${JSON.stringify(next, null, 2)}\n`);
console.log(`fetch-cards: ${Object.keys(next).length} card images (${Object.keys(next).join(", ")})`);
