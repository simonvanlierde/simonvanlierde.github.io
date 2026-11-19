import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { outsideRepos } from "../../src/data/externals.ts";
import { ProjectSchema } from "../../src/data/projectSchema.ts";
import { card, dockHtml, esc, restHtml } from "../../src/data/systemCards.ts";
import { type Geometry, LP, layout, PORTX, XT } from "../../src/data/systemLayout.ts";
import { systemInput } from "../../src/data/systemMap.ts";
import { buildModel, type MapInput, MIN_ROUTES, MIN_STATIONS } from "../../src/data/systemModel.ts";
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
