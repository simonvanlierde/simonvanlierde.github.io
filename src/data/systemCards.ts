// The card shown for a selected item: its name, one line, its dated numbers, what it connects to and
// its links. Built at build time as HTML, once for the dock under the figure and once for the phone's sheet.
import { type Model, plural, RELATION_NAMES, SET_NAMES } from "./systemModel.ts";

export const esc = (s: string | number) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const GLYPH: Record<string, string> = {
  platform: '<path d="M-4 -3.4H4M-4 0H4M-4 3.4H4"/>',
  tool: '<circle r="3.6"/><circle class="dot" r="1"/>',
  performance: '<path d="M-4.6 -3.6L-1.2 0L-4.6 3.6M0.6 -3.6L4 0L0.6 3.6"/>',
  "check-or-standard": '<path d="M-3.8 0.2L-1.1 3L3.9 -3"/>',
  resource: '<path d="M-4.6 -3.6H-.5V3.6H-4.6ZM.5 -3.6H4.6V3.6H.5Z"/>',
  library: '<rect x="-3.4" y="-4.2" width="6.8" height="8.4" rx="1.4"/>',
};
export const glyphPaths = (kind: string) => GLYPH[kind] ?? "";

/** A 16px icon with its word as the accessible name. */
export const glyph = (kind: string, label: string, size = 16) =>
  `<svg viewBox="-8 -8 16 16" width="${size}" height="${size}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${glyphPaths(kind)}</svg>`;

interface Row {
  t: string;
  /** A date shown right-aligned, or a count. */
  d?: string;
  c?: string | number;
}
export interface Card {
  title: string;
  sub: string;
  glyph: string | null;
  line: string;
  links: string;
  rows: Row[];
  /** The caption under the dock, and what a screen reader hears on selection. */
  cap: string;
  cols?: number;
}

const byNewest = (a: { d: string; n: number }, b: { d: string; n: number }) => b.d.localeCompare(a.d) || b.n - a.n;
const link = (href: string, text: string, cls = "") =>
  `<a href="${esc(href)}"${cls ? ` class="${cls}"` : ""}${href.startsWith("http") ? ' rel="noopener"' : ""}>${esc(text)}</a>`;
const k = (t: string) => `<span class="k">${t}</span>`;
const dim = (t: string) => `<span class="d">${t}</span>`;
/** A range's end date without a repeated year: Firefox will not wrap inside a date, so the full form needs a line the wide card lacks. */
const sameYear = (from: string, to: string) => (from.slice(0, 5) === to.slice(0, 5) ? to.slice(5) : to);

export function card(m: Model, key: string): Card {
  const { P, L, DS, ST, E, nameOf } = m;
  const t0 = key[0];
  if (t0 === "p") {
    const p = P.get(key.slice(2));
    if (!p) throw new Error(`no project ${key}`);
    const out = (kind: string) => E.filter((e) => e.src === key && e.kind === kind);
    const ck = out("checks");
    const imp = out("improves");
    const uses = out("uses");
    const pub = out("pub");
    const rows: Row[] = [];
    if (p.version && p.released && p.releases)
      rows.push({
        t: `${k(esc(`v${p.version.replace(/^v/, "")}`))} ${dim(`· ${p.released} · ${plural(p.releases, "release")}`)}`,
      });
    if (ck.length)
      rows.push({
        t: `${k(RELATION_NAMES.checks)} ${dim(`${plural(ck.length, "library", "libraries")}: ${ck.map((e) => esc(nameOf(e.dst) ?? "")).join(", ")}`)}`,
      });
    if (uses.length) rows.push({ t: `${k("Reads")} ${dim(uses.map((e) => esc(nameOf(e.dst) ?? "")).join(", "))}` });
    if (pub.length) rows.push({ t: `${k("Publishes")} ${dim(pub.map((e) => esc(nameOf(e.dst) ?? "")).join(", "))}` });
    for (const e of imp) {
      const l = L.get(e.dst.slice(2));
      for (const x of [...(l?.prs.filter((pr) => pr.via === p.id) ?? [])].sort(byNewest))
        rows.push({ t: `${k(RELATION_NAMES.improves)} ${link(x.u, `${l?.name} #${x.n} ${x.t}`)}`, d: x.d });
    }
    const nI = imp.reduce((s, e) => s + e.n, 0);
    const cap = `Highlighted: ${[ck.length ? `tested against ${plural(ck.length, "library", "libraries")}` : "", nI ? plural(nI, "merged PR") : "", uses.length ? `${uses.length} read` : "", pub.length ? `${pub.length} published` : ""].filter(Boolean).join(", ") || "no lines"}`;
    return {
      title: p.name,
      sub: m.kindLabel(p.kind),
      glyph: p.kind,
      line: p.line,
      links: [
        p.demo ? link(p.demo, "Demo") : "",
        link(p.url, "Source"),
        link(`/projects/${p.id}/`, "Read the story", "go"),
      ].join(""),
      rows,
      cap,
    };
  }
  if (t0 === "l") {
    const l = L.get(key.slice(2));
    if (!l) throw new Error(`no library ${key}`);
    const ck = E.filter((e) => e.dst === key && e.kind === "checks" && e.src[0] === "p");
    const rows: Row[] = [...l.prs].sort(byNewest).map((x) => ({
      t: `${link(x.u, `#${x.n} ${x.t}`)}${x.via ? ` ${dim(`via ${esc(P.get(x.via)?.name ?? "")}`)}` : ""}`,
      d: x.d,
    }));
    if (ck.length) rows.push({ t: `${k("Tested by")} ${dim(ck.map((e) => esc(nameOf(e.src) ?? "")).join(", "))}` });
    const untied = l.prs.filter((x) => !x.via).length;
    const count = l.prs.length;
    return {
      cols: 2,
      title: l.name,
      sub: `Library · ${l.family}`,
      glyph: "library",
      line: count
        ? `${plural(count, "merged PR")}, ${l.prs[0].d} to ${sameYear(l.prs[0].d, l.prs[count - 1].d)}.${untied ? ` ${untied} on my own.` : ""}`
        : "No merged PRs of mine. A project of mine tests against it.",
      links: [
        link(l.url, "Source"),
        count ? link(`${l.url}/pulls?q=is%3Apr+is%3Amerged+author%3Asimonvanlierde`, "All my PRs") : "",
      ].join(""),
      rows,
      cap: `Highlighted: ${[count ? plural(count, "merged PR") : "", ck.length ? `tested by ${plural(ck.length, "project")}` : ""].filter(Boolean).join(", ") || "this library"}`,
    };
  }
  if (t0 === "d") {
    const d = DS.get(key.slice(2));
    if (!d) throw new Error(`no dataset ${key}`);
    const pr = P.get(d.proj);
    const st = ST.get(d.stage);
    const role = d.role === "pub" ? "Published by" : "Read by";
    return {
      title: d.name,
      sub: d.role === "pub" ? "Dataset I publish" : "Dataset I read",
      glyph: "resource",
      line: `${role} ${pr?.name}, stage ${st?.n}: ${st?.label}.`,
      links: d.url ? link(d.url, "Source") : "",
      rows: [
        { t: `${k(role)} ${dim(esc(pr?.name ?? ""))}` },
        { t: `${k("Stage")} ${dim(esc(ST.get(pr?.stage ?? "")?.label ?? ""))}` },
      ],
      cap: `Highlighted: this dataset and ${pr?.name}`,
    };
  }
  if (t0 === "s") {
    const s = ST.get(key.slice(2));
    if (!s) throw new Error(`no stage ${key}`);
    const ps = m.projectsOf(s.id);
    const dir = E.filter((e) => e.src === key);
    const n = dir.reduce((a, e) => a + e.n, 0);
    const pk = new Set(ps.map((p) => `p:${p.id}`));
    const cnt = new Map<string, { n: number; ck: boolean }>();
    const bump = (dst: string, fn: (c: { n: number; ck: boolean }) => void) => {
      const c = cnt.get(dst) ?? { n: 0, ck: false };
      fn(c);
      cnt.set(dst, c);
    };
    for (const e of E.filter((x) => pk.has(x.src) && x.dst[0] === "l"))
      bump(e.dst, (c) => {
        if (e.kind === "improves") c.n += e.n;
        else c.ck = true;
      });
    for (const e of dir)
      bump(e.dst, (c) => {
        c.n += e.n;
      });
    const lr = [...cnt].sort((a, b) => b[1].n - a[1].n || (nameOf(a[0]) ?? "").localeCompare(nameOf(b[0]) ?? ""));
    return {
      cols: 3,
      title: s.label,
      sub: `Stage ${s.n}`,
      glyph: null,
      line: `${ps.map((p) => p.name).join(", ") || "No projects"}. ${plural(lr.length, "library", "libraries")}${n ? `, ${m.directOf(s.id).text}` : ""}.`,
      links: "",
      rows: lr.map(([id, c]) => ({ t: k(esc(nameOf(id) ?? "")), c: c.n ? c.n : "tested" })),
      cap: `Highlighted: ${plural(ps.length, "project")}${n ? `, ${plural(n, "direct PR")}` : ""}`,
    };
  }
  const r = m.routes.get(key.slice(2));
  if (!r) throw new Error(`no route ${key}`);
  const libs = r.reach.filter((x) => x[0] === "l").map((x) => nameOf(x) ?? "");
  const dsets = r.reach.filter((x) => x[0] === "d").map((x) => nameOf(x) ?? "");
  const rows: Row[] = [{ t: `${k("Projects")} ${dim(r.projs.map((id) => esc(P.get(id)?.name ?? "")).join(", "))}` }];
  if (libs.length) rows.push({ t: `${k("Libraries")} ${dim(esc(libs.join(", ")))}` });
  if (dsets.length) rows.push({ t: `${k("Datasets")} ${dim(esc(dsets.join(", ")))}` });
  const reaching = new Set(r.edges.map((id) => m.EB.get(id)?.src));
  const idle = r.projs.filter((id) => !reaching.has(`p:${id}`));
  if (idle.length)
    rows.push({
      t: `${k("No library or dataset reached")} ${dim(esc(idle.map((id) => P.get(id)?.name ?? "").join(", ")))}`,
    });
  return {
    title: r.label,
    sub: SET_NAMES[r.set],
    glyph: r.set === "kind" ? r.id : null,
    line: `${plural(r.projs.length, "project")}, reaches ${plural(libs.length, "library", "libraries")}${dsets.length ? ` and ${plural(dsets.length, "dataset")}` : ""}.`,
    links: "",
    rows,
    cap: `Highlighted: ${r.label}, ${plural(r.projs.length, "project")}`,
  };
}

const rowsHtml = (m: Model, rows: Row[]) =>
  rows
    .map(
      (r) =>
        `<li><span class="fv">${r.t}</span>${r.c !== undefined ? `<span class="fd">${r.c}</span>` : r.d ? `<time class="fd" datetime="${r.d}">${r.d}</time>` : "<span></span>"}</li>`,
    )
    .join("");

/** The dock's content for a card. The close button is part of the dock, not of this. */
export function dockHtml(m: Model, c: Card) {
  return `<div class="dk-a"><div class="dk-top"><div class="dk-id"><h2>${esc(c.title)}</h2><span class="kd">${c.glyph ? glyph(c.glyph, c.sub.split(" · ")[0]) : ""}${esc(c.sub)}</span></div></div><p class="ln dk-ln"><span class="lt1">${esc(c.line)}</span></p>${c.links ? `<div class="links">${c.links}</div>` : ""}</div><ul class="dk-l${c.cols ? ` c${c.cols}` : ""}">${rowsHtml(m, c.rows)}</ul>`;
}
/** The phone sheet's body: the line, the links and every row. */
export function sheetHtml(m: Model, c: Card) {
  return `<p class="ln">${esc(c.line)}</p>${c.links ? `<div class="links">${c.links}</div>` : ""}<div class="sh-more"><ol>${rowsHtml(m, c.rows)}</ol><p class="d">${esc(c.cap)}</p></div>`;
}
/** The work-type key: one glyph per kind. */
export const kindKey = (m: Model) =>
  m.input.kinds.map((k) => `<span>${glyph(k.id, k.label)}${esc(k.short)}</span>`).join("");
/** Nothing pinned: one line of counts. */
export function restHtml(m: Model) {
  const i = m.input;
  const t = m.totals;
  return `<div class="rest-l"><p><b>${i.projects.length}</b> projects in ${i.stages.length} stages, <b>${i.libs.length}</b> libraries, <b>${i.dsets.length}</b> datasets, <b>${t.prs}</b> merged PRs: <b>${t.tied}</b> through a project, <b>${t.untied}</b> on my own</p></div>`;
}

const plain = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&quot;/g, '"');

/**
 * The height the dock needs for the tallest card in a dock `width` px wide, with the compact frame's layout
 * (header across the top, list in `cols` columns under it). Text is measured by character count, so it errs high:
 * the e2e test pins every item and fails when a card still overflows. The dock's padding and border (12), the caption
 * under it (20) and 4px of slack come on top of the tallest card.
 */
export function dockNeed(m: Model, width: number) {
  return Math.ceil(Math.max(...Object.values(cardNeeds(m, width))) + 12 + 20 + 4);
}

/** The height of each card's content in a dock `width` px wide, by item key. */
export function cardNeeds(m: Model, width: number) {
  const inner = width - 28;
  const lines = (text: string, px: number, avail: number) => Math.max(1, Math.ceil((text.length * px * 0.5) / avail));
  const keys = [
    ...[...m.P.keys()].map((i) => `p:${i}`),
    ...[...m.L.keys()].map((i) => `l:${i}`),
    ...[...m.DS.keys()].map((i) => `d:${i}`),
    ...[...m.ST.keys()].map((i) => `s:${i}`),
    ...[...m.routes.keys()].map((i) => `r:${i}`),
  ];
  const need: Record<string, number> = {};
  for (const key of keys) {
    const c = card(m, key);
    const links = [...c.links.matchAll(/>([^<]+)<\/a>/g)].map((x) => x[1].length * 7.4 + 18);
    const linksW = links.length ? links.reduce((a, b) => a + b, 0) + 5 * (links.length - 1) : 0;
    const left = inner - 40 - (linksW ? linksW + 16 : 0);
    const header = Math.max(lines(c.title, 17, left) * 24 + 18 + lines(c.line, 13.5, left) * 18, linksW ? 26 : 0);
    const cols = c.cols ?? 1;
    const colW = (inner - 20 * (cols - 1)) / cols;
    const hs = c.rows.map((r) => lines(plain(r.t), 13, colW - (r.d || r.c !== undefined ? 92 : 0)) * 16);
    const total = hs.reduce((a, b) => a + b, 0);
    const list = cols > 1 ? Math.ceil(total / cols + Math.max(0, ...hs) / 3) : total;
    need[key] = header + 6 + 5 + list;
  }
  return need;
}
