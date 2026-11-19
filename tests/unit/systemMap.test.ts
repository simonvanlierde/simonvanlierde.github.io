import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { outsideRepos } from "../../src/data/externals.ts";
import { ProjectSchema } from "../../src/data/projectSchema.ts";
import { card, dockHtml, esc, restHtml } from "../../src/data/systemCards.ts";
import { COMPACT, type Geometry, LP, layout, PORTX, sample, XT } from "../../src/data/systemLayout.ts";
import { systemInput } from "../../src/data/systemMap.ts";
import { buildModel, type MapInput, MIN_ROUTES, MIN_STATIONS } from "../../src/data/systemModel.ts";
import { renderSvg, twin } from "../../src/data/systemRender.ts";
import upstreamJson from "../../src/data/upstream.json" with { type: "json" };
import { upstream } from "../../src/data/upstream.ts";
import { stressInput } from "../fixtures/stressMap.ts";

const dir = resolve(import.meta.dirname, "../../src/content/projects");
const entries = readdirSync(dir)
  .filter((name) => name.endsWith(".md"))
  .map((name) => ({
    id: name.slice(0, -3),
    data: ProjectSchema.parse(parse(readFileSync(resolve(dir, name), "utf8").split(/^---$/m)[1])),
  }));
const real = systemInput(entries);
const model = buildModel(real);
const geo = layout(model);
const compact = layout(model, COMPACT);

const overlaps = (g: Geometry) => {
  const out: string[][] = [];
  const b = g.boxes;
  for (let i = 0; i < b.length; i++)
    for (let j = i + 1; j < b.length; j++)
      if (b[i].x < b[j].x + b[j].w && b[j].x < b[i].x + b[i].w && b[i].y < b[j].y + b[j].h && b[j].y < b[i].y + b[i].h)
        out.push([b[i].key, b[j].key]);
  return out;
};

test("every total on the figure is derived from the PR snapshot and the graph", () => {
  const inStages = upstream.filter((u) => !outsideRepos.has(u.repo));
  const drawn = inStages.reduce((s, u) => s + u.prs.length, 0);
  assert.equal(model.totals.prs, drawn);
  assert.equal(real.libs.filter((l) => l.prs.length).length, inStages.length);
  assert.equal(model.totals.tied + model.totals.untied, drawn);
  const outside = upstream.filter((u) => outsideRepos.has(u.repo));
  assert.deepEqual(real.outside, { prs: outside.reduce((s, u) => s + u.prs.length, 0), libs: outside.length });
  assert.match(
    model.countLine,
    new RegExp(
      `^Counted ${real.asOf}: ${drawn} merged PRs = ${model.totals.untied} with no project of mine \\+ ${model.totals.tied} through a project\\.`,
    ),
  );
  assert.match(
    restHtml(model),
    new RegExp(
      `<b>${real.projects.length}</b> projects in ${real.stages.length} stages, <b>${real.libs.length}</b> libraries`,
    ),
  );
  // every drawn PR has a title and a date, and a line in the card
  for (const l of real.libs)
    for (const pr of l.prs)
      assert.ok(pr.t && /^\d{4}-\d{2}-\d{2}$/.test(pr.d) && pr.u.startsWith("https://github.com/"), `${l.id}#${pr.n}`);
});

test("a route needs two stations and one library or dataset; a set needs three routes", () => {
  for (const [set, routes] of model.sets) {
    for (const r of routes)
      assert.equal(r.offered, r.projs.length >= MIN_STATIONS && r.reach.length >= 1, `${set}|${r.id}`);
    assert.equal(model.shown.includes(set), routes.filter((r) => r.offered).length >= MIN_ROUTES, set);
  }
  assert.ok(model.shown.includes("relation") && model.shown.includes("kind"));
  assert.ok(!model.shown.includes("theme"), "no data names a theme yet");
});

test("every route is continuous from its port to its library", () => {
  const rows = new Map(model.input.libs.map((l) => [l.id, geo.lyOf[l.id]]));
  for (const f of geo.flows) {
    const port = geo.ports.find((p) => p.key === f.src);
    assert.ok(port, f.key);
    for (const e of f.br) {
      for (const sub of e.dp.split(/(?=M)/)) {
        const nums = (sub.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
        const [x0, y0] = nums;
        const [x1, y1] = nums.slice(-2);
        // a branch starts on its trunk, any other line at the port
        assert.ok(f.dt ? x0 >= PORTX : Math.abs(x0 - (PORTX + 2.5)) < 0.1, `${e.id} starts at the port or its trunk`);
        assert.ok(f.dt || Math.abs(y0 - port.y) <= port.h / 2 + 0.5, `${e.id} starts inside the port`);
        assert.ok(Math.abs(x1 - (XT - 4)) < 0.1, `${e.id} ends at the library column`);
        assert.ok(Math.abs(y1 - (rows.get(e.dst.slice(2)) as number)) <= LP / 2, `${e.id} ends in its library's row`);
      }
      assert.equal((e.dp.match(/M/g) ?? []).length, e.kind === "checks" ? 1 : e.n, `${e.id} draws one line per PR`);
    }
    const trunkEnd = Number(f.dt?.match(/(-?\d+(\.\d+)?) -?\d+(\.\d+)?$/)?.[1] ?? f.xt);
    assert.ok(Math.abs(trunkEnd - f.xt) < 0.1, `${f.key} trunk ends where its branches start`);
  }
});

test("lanes keep the route order, and the layout is the same every time", () => {
  for (const set of model.shown) {
    const xs = geo.lanes.filter((l) => l.set === set).map((l) => l.x);
    assert.deepEqual(
      xs,
      [...xs].sort((a, b) => a - b),
    );
    assert.deepEqual(
      geo.lanes.filter((l) => l.set === set).map((l) => l.route),
      model
        .offered(set)
        .map((r) => `${set}|${r.id}`)
        .filter((r) => geo.lanes.some((l) => l.route === r)),
    );
  }
  assert.equal(JSON.stringify(layout(buildModel(real))), JSON.stringify(geo));
});

test("labels never overlap, and the real figure fits the first screen", () => {
  assert.deepEqual(overlaps(geo), []);
  assert.equal(geo.H, 900);
  assert.ok(geo.dock.top + geo.dock.height <= geo.H - 30);
  assert.ok(geo.dock.width >= 600);
  // stations sit 24px apart and library rows 25px apart, so every hit area is at least 24px
  const ys = real.projects.map((p) => geo.stY[p.id]).sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 24);
  const ly = Object.values(geo.lyOf).sort((a, b) => a - b);
  for (let i = 1; i < ly.length; i++) assert.ok(ly[i] - ly[i - 1] >= 24);
});

test("projected data with 35 projects, 100 PRs and three themes holds, and Family and Theme appear by the rule", () => {
  const input: MapInput = stressInput();
  assert.equal(input.projects.length, 35);
  assert.equal(
    input.libs.reduce((s, l) => s + l.prs.length, 0),
    100,
  );
  assert.equal(input.themes?.length, 3);
  const m = buildModel(input);
  assert.ok(m.shown.includes("family"), "six families pass the rule");
  assert.ok(m.shown.includes("theme"), "three themes with six stations each make a set");
  const two = buildModel({ ...input, themes: input.themes?.slice(0, 2) });
  assert.ok(!two.shown.includes("theme"), "two themes are fewer than the three a set needs");
  for (const mm of [m, two]) {
    const g = layout(mm);
    assert.deepEqual(overlaps(g), []);
    assert.ok(g.H > 900, "the figure grows instead of squeezing");
    for (const f of g.flows) for (const e of f.br) assert.ok(e.dp.startsWith("M"), e.id);
  }
});

test("a card names its numbers from the data, and a PR shows its title, date and link", () => {
  const lib = card(model, "l:oie-mines-paristech/lca_algebraic");
  const html = dockHtml(model, lib);
  const pr = real.libs.find((l) => l.id === "oie-mines-paristech/lca_algebraic")?.prs[0];
  assert.ok(pr);
  assert.ok(html.includes(`#${pr.n} ${esc(pr.t)}`) && html.includes(pr.d) && html.includes(pr.u));
  const proj = card(model, "p:brightway-benchmarks");
  assert.match(proj.line, /\S/);
  assert.match(proj.links, /Read the story/);
  for (const key of ["p:r9lab", "d:bag", "s:collect", "r:relation|checks"]) assert.ok(card(model, key).title, key);
});

/** Pairs of lines from different flows that cross. At rest a stage's direct PRs are one line per family. */
const restCrossings = (g: Geometry) => {
  const lines: { flow: string; pts: [number, number][] }[] = [];
  for (const f of g.flows) {
    if (f.dt) lines.push({ flow: f.key, pts: sample(f.dt) });
    if (f.rt) lines.push({ flow: f.key, pts: sample(f.rt) });
    for (const e of f.br)
      for (const d of f.rt ? [e.ap] : e.dp.split(/(?=M)/)) lines.push({ flow: f.key, pts: sample(d) });
  }
  const ccw = (a: number[], b: number[], c: number[]) => (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0]);
  const cross = (a: number[], b: number[], c: number[], d: number[]) =>
    ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  let n = 0;
  for (let i = 0; i < lines.length; i++)
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[i].flow === lines[j].flow) continue;
      const [p, q] = [lines[i].pts, lines[j].pts];
      let hit = false;
      for (let a = 1; a < p.length && !hit; a++)
        for (let b = 1; b < q.length && !hit; b++) hit = cross(p[a - 1], p[a], q[b - 1], q[b]);
      if (hit) n++;
    }
  return n;
};

// Measured before the rest state drew one line per (stage, family): 100 crossing pairs among 55 lines,
// with the libraries in barycentre order and every PR drawn. The rank order and the trunks must not exceed it.
const CROSSINGS_BEFORE = 100;

test("at rest the corridor draws fewer lines and no more crossings than before", () => {
  const n = restCrossings(geo);
  assert.ok(n <= CROSSINGS_BEFORE, `${n} crossing pairs at rest`);
  const direct = geo.flows.filter((f) => f.rt);
  assert.ok(direct.length > 0 && direct.every((f) => f.br.every((e) => e.ap.startsWith("M"))));
  assert.ok(restCrossings(compact) <= CROSSINGS_BEFORE);
});

test("libraries rank by merged PRs inside a family, and the families keep the stage order", () => {
  for (const f of real.families) {
    const ls = geo.libOrder.flatMap((id) => real.libs.filter((l) => l.id === id && l.family === f));
    for (let i = 1; i < ls.length; i++) {
      const [a, b] = [ls[i - 1], ls[i]];
      assert.ok(
        a.prs.length > b.prs.length || (a.prs.length === b.prs.length && a.name.localeCompare(b.name) <= 0),
        `${a.name} before ${b.name}`,
      );
    }
  }
  const firstOf = (f: string) => geo.famY[f].y;
  assert.deepEqual(
    [...real.families].sort((a, b) => firstOf(a) - firstOf(b)),
    real.families,
  );
});

test("the compact frame fits 1100px, wraps long dataset names, and keeps every label apart", () => {
  assert.deepEqual(overlaps(compact), []);
  // The text boxes are 0.52em per character, wide on purpose; a family header's estimate runs past the edge, its real width does not.
  assert.ok(compact.boxes.filter((b) => !b.key.startsWith("f:")).every((b) => b.x >= -8 && b.x + b.w <= COMPACT.W));
  assert.ok(compact.dock.width >= 600 && compact.dock.top + compact.dock.height <= compact.H - 30);
  const ys = Object.values(compact.lyOf).sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 24);
});

test("a route card names the stations that reach nothing", () => {
  const html = JSON.stringify(card(model, "r:kind|performance").rows);
  assert.match(html, /No library or dataset reached/);
});

type Release = { tag: string; published: string; count: number };
const releaseOf = (url: string) =>
  (upstreamJson.releases as Record<string, Release>)[url.replace("https://github.com/", "")];
const releaseRow = (id: string) => JSON.stringify(card(model, `p:${id}`).rows[0]) ?? "";

test("every project whose repo has releases shows the release line", () => {
  const withRelease = real.projects.filter((p) => releaseOf(p.url));
  assert.ok(withRelease.length > 0);
  for (const p of withRelease) {
    const rel = releaseOf(p.url);
    assert.ok(releaseRow(p.id).includes(`>${rel.tag}<`), `${p.id} tag`);
    assert.ok(releaseRow(p.id).includes(`${rel.published} · ${rel.count} release`), `${p.id} date and count`);
  }
  assert.match(releaseRow("brightway-benchmarks"), /v0\.3\.0<.*· 2026-11-16 · 3 releases/);
});

test("a project whose repo has no release shows no release line", () => {
  const without = real.projects.filter((p) => !releaseOf(p.url));
  assert.ok(without.length > 0);
  for (const p of without) assert.doesNotMatch(releaseRow(p.id), / · \d+ releases?/, p.id);
});

test("a PR list runs newest first", () => {
  const dates = card(model, "l:SALib/SALib").rows.flatMap((r) => (r.d ? [r.d] : []));
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test("every trunk count at rest carries its unit", () => {
  const counts = [...renderSvg(model, geo, null).matchAll(/class="an"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.ok(counts.length > 0);
  for (const c of counts) assert.match(c, /^\d+ PRs$/);
});

test("the table twin lists every edge the figure draws, in the row of its source", () => {
  const rows = [...twin(model).matchAll(/<tr>(.*?)<\/tr>/g)].map((m) =>
    [...m[1].matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map((c) => c[1].replace(/<[^>]+>/g, "").replaceAll("&amp;", "&")),
  );
  const rowOf = (name: string) => rows.find((r) => r[0] === name) as string[];
  const column = { checks: 4, improves: 5, ds: 6, pp: 7 };
  for (const e of model.E) {
    const src = model.nameOf(e.src) as string;
    const dst = model.nameOf(e.dst) as string;
    if (e.src[0] === "p") {
      const col = e.ds ? column.ds : e.pp ? column.pp : column[e.kind as "checks" | "improves"];
      assert.ok(rowOf(src)[col]?.includes(dst), `${e.id}: ${src} lists ${dst}`);
    }
    if (e.dst[0] === "l") assert.ok(rowOf(dst)[5].includes(src), `${e.id}: ${dst} lists ${src}`);
  }
});

test("a figure with no staged project lays out and has no default pin", () => {
  const empty = buildModel({
    ...real,
    projects: [],
    dsets: [],
    reads: [],
    checks: [],
    libs: real.libs.map((l) => ({ ...l, prs: l.prs.map(({ via: _via, ...p }) => p) })),
  });
  assert.equal(empty.defaultPin, null);
  assert.doesNotThrow(() => layout(empty));
  assert.doesNotThrow(() => layout(empty, COMPACT));
});
