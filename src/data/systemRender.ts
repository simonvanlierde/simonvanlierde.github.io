// Static HTML for the home figure: the SVG of the desktop map, the phone's stage list, the route
// controls and the table twin. Astro prints these strings; the page script then only toggles classes,
// so the figure, the pinned card and the table are all there with JavaScript off.
import { card, dockHtml, esc, glyph, glyphPaths, restHtml, sheetHtml } from "./systemCards.ts";
import { connectorPath } from "./systemConnector.ts";
import { type Geometry, LP, PIT, wrapName } from "./systemLayout.ts";
import { type Edge, type EdgeKind, type Model, plural, RELATION_NAMES, SET_NAMES, type SetId } from "./systemModel.ts";

const f1 = (n: number) => +n.toFixed(1);
const lc = (c: string | undefined) => (c ? ` style="--lc:${c}"` : "");

export function pAria(m: Model, id: string) {
  const p = m.P.get(id);
  const es = m.E.filter((e) => e.src === `p:${id}`);
  const n = es.filter((e) => e.kind === "improves").reduce((s, e) => s + e.n, 0);
  return `${p?.name}, project, ${m.kindLabel(p?.kind ?? "").toLowerCase()}. Tested against ${plural(es.filter((e) => e.kind === "checks").length, "library", "libraries")}. Contributed ${plural(n, "merged pull request")}. ${plural(es.filter((e) => e.ds).length, "dataset")}.`;
}

/** A node's name comes from its own text; what that text lacks goes in its description. */
const more = (m: Model, k: string, label: string) => {
  const n = m.nameOf(k) ?? "";
  return label.startsWith(`${n}, `) ? label.slice(n.length + 2) : label;
};

/** The nodes in keyboard order along the spine: each stage head, then its stations. */
export const spineOrder = (m: Model) =>
  m.input.stages.flatMap((s) => [`s:${s.id}`, ...m.projectsOf(s.id).map((p) => `p:${p.id}`)]);

export function renderSvg(m: Model, g: Geometry, pin: string | null, sfx = "") {
  const { XS, LBL, PORTX, XT, TX, CNT, DATE, XL, W, compact } = g.k;
  const { input, E, L, P } = m;
  const { eS, nS, ec, nc } = m.litOf(pin);
  const edgeFlow = new Map<string, Geometry["flows"][number]>();
  for (const f of g.flows) for (const e of f.br) edgeFlow.set(e.id, f);
  const glow: string[] = [];
  const ground: string[] = [];
  const casing: string[] = [];
  const lit: string[] = [];
  const path = (cls: string, d: string, attrs: string) => `<path class="${cls}" d="${d}" ${attrs}/>`;
  for (const e of E) {
    const d = g.paths.get(e.id) ?? "";
    const on = eS.has(e.id);
    const c = ec.get(e.id);
    const thin = e.kind === "improves" && (edgeFlow.get(e.id)?.m ?? 0) > 2 ? " thin" : "";
    const b = path(
      `rb ${e.kind}${thin}${e.direct ? " direct" : ""}${on ? " lit" : ""}`,
      d,
      `data-e="${esc(e.id)}"${lc(c)}`,
    );
    (on ? lit : ground).push(b);
    casing.push(
      path(`case${on ? " on" : ""}`, d, `stroke-width="${e.kind === "improves" ? 6.4 : 4.4}" data-ec="${esc(e.id)}"`),
    );
    glow.push(
      path(
        `glow${on && e.kind !== "pub" ? " on" : ""}`,
        d,
        `stroke-width="${e.kind === "improves" ? 8 : 6}" data-eg="${esc(e.id)}"${lc(c)}`,
      ),
    );
  }
  for (const f of g.flows) {
    if (!f.dt) continue;
    const le = f.br.find((e) => eS.has(e.id));
    const c = le ? ec.get(le.id) : undefined;
    const on = !!le;
    (on ? lit : ground).push(path(`rb checks trunk${on ? " lit" : ""}`, f.dt, `data-t="${esc(f.key)}"${lc(c)}`));
    casing.push(path(`case${on ? " on" : ""}`, f.dt, `stroke-width="4.4" data-tc="${esc(f.key)}"`));
    glow.push(path(`glow${on ? " on" : ""}`, f.dt, `stroke-width="6" data-tg="${esc(f.key)}"${lc(c)}`));
  }

  // At rest a stage's direct PRs are one line per family, with its count where it leaves the stage.
  const agg: string[] = [];
  for (const f of g.flows) {
    if (!f.rt) continue;
    agg.push(path("rb improves agg", f.rt, ""), ...f.br.map((e) => path("rb improves agg", e.ap, "")));
    if (f.cn) {
      const to = `${plural(f.cn.n, "merged PR")} from ${m.nameOf(f.src)} to ${f.fam} libraries, made on my own`;
      agg.push(
        `<text class="an" x="${f.cn.x}" y="${f.cn.y}" role="img" aria-label="${esc(to)}">${plural(f.cn.n, "PR")}</text>`,
      );
    }
  }
  ground.push(...agg);

  const spine: string[] = [
    `<path class="spine sp" d="M${XS} 188V${g.spineEnd}" stroke-width="4" pathLength="1"/>`,
    `<path class="spine" d="M${XS - 34} ${g.spineEnd + 2}H${XS + 66}" stroke-width="7"/>`,
    `<path class="spine" d="M${XS - 12} ${g.hdrY.infrastructure ?? g.spineEnd}V${g.spineEnd}" stroke-width="1.6" stroke-opacity=".7"/>`,
    `<text class="sc" x="${XS + 80}" y="${g.spineEnd + 7}">under all five</text>`,
  ];
  const dys = Object.values(g.ds);
  if (dys.length) spine.push(`<path class="wspine" d="M${XL + 0.5} ${Math.min(...dys)}V${Math.max(...dys)}"/>`);
  spine.push(`<text class="hd" x="28" y="${compact ? 196 : 212}">Datasets</text>`);
  const words = new Map<string, string>();
  for (const d of input.dsets) {
    const cur = words.get(d.role);
    if (!cur || g.ds[d.id] < g.ds[cur]) words.set(d.role, d.id);
  }
  for (const [role, id] of words)
    spine.push(
      `<text class="sc" x="${XL + (compact ? 10 : 22)}" y="${g.ds[id] - 8}" font-weight="600">${role === "pub" ? "publishes" : "reads"}</text>`,
    );
  for (const p of g.ports) {
    const on = nS.has(p.key) && [...eS].some((id) => m.EB.get(id)?.src === p.key);
    spine.push(`<path class="stub${on ? " lit" : ""}" d="${p.stub}" data-s="${esc(p.key)}"/>`);
    spine.push(
      `<rect class="port${on ? " lit" : ""}" x="${PORTX - 2.5}" y="${f1(p.y - p.h / 2)}" width="5" height="${f1(p.h)}" rx="2.5" data-s="${esc(p.key)}"/>`,
    );
  }

  const lanes = m.shown
    .map((set) => {
      const body = g.lanes
        .filter((l) => l.set === set)
        .map((l) => {
          const r = m.routes.get(l.route);
          const on = pin === `r:${l.route}`;
          return `<g data-lane="${esc(l.route)}" style="--lc:${r?.color}"><path class="lane${on ? " lit" : ""}" d="M${l.x} ${l.y0}V${l.y1}"/>${l.dots.map((y) => `<circle class="ldot${on ? " lit" : ""}" cx="${l.x}" cy="${y}" r="2.8"/>`).join("")}</g>`;
        })
        .join("");
      return `<g data-lane-set="${set}"${set === "relation" ? "" : ' class="off"'}>${body}</g>`;
    })
    .join("");

  const rover = pin ?? spineOrder(m)[0];
  const nodeAttrs = (k: string, label: string) =>
    `class="node ${k[0] === "s" ? "sh" : k[0] === "p" ? "pj" : k[0] === "d" ? "ds" : "lb"}${nS.has(k) ? " lit" : ""}${pin === k ? " sel" : ""}" data-k="${esc(k)}" role="button" tabindex="${k === rover ? 0 : -1}" aria-pressed="${pin === k}" aria-description="${esc(more(m, k, label))}"${lc(nS.has(k) ? nc.get(k) : undefined)}`;
  const nodes: string[] = [];
  for (const s of input.stages) {
    const yy = g.hdrY[s.id];
    const direct = E.filter((e) => e.src === `s:${s.id}`).reduce((a, e) => a + e.n, 0);
    const label = `${s.label}, stage ${s.n}, ${plural(m.projectsOf(s.id).length, "project")}${direct ? `, ${m.directOf(s.id).text.replace("merged PR", "merged pull request")}` : ""}`;
    nodes.push(
      `<g ${nodeAttrs(`s:${s.id}`, label)} data-y="${yy}"><rect class="hit" x="${XS - 16}" y="${yy - PIT / 2}" width="${PORTX - XS + 6}" height="${PIT}"/><rect class="ring" x="${XS - 14}" y="${yy - PIT / 2 + 1}" width="${PORTX - XS + 2}" height="${PIT - 2}" rx="5"/><path class="tick" d="M${XS - 8} ${yy}H${XS + 8}"/><text class="sh" x="${LBL}" y="${yy + 5}"><tspan class="sn">${s.n < input.stages.length ? `${s.n}  ` : ""}</tspan>${esc(s.label)}${direct ? `<tspan class="sc">   ${plural(direct, "PR")}</tspan>` : ""}</text></g>`,
    );
  }
  for (const p of input.projects) {
    const yy = g.stY[p.id];
    nodes.push(
      `<g ${nodeAttrs(`p:${p.id}`, pAria(m, p.id))} data-y="${yy}"><rect class="hit" x="${XS - 16}" y="${yy - PIT / 2}" width="${PORTX - XS + 6}" height="${PIT}"/><rect class="ring" x="${XS - 14}" y="${yy - PIT / 2 + 1}" width="${PORTX - XS + 2}" height="${PIT - 2}" rx="5"/><circle class="disc" cx="${XS}" cy="${yy}" r="9"/><g transform="translate(${XS} ${yy})" class="glyph" role="img" aria-label="${esc(m.kindLabel(p.kind))}">${glyphPaths(p.kind)}<title>${esc(m.kindLabel(p.kind))}</title></g><text class="pn" x="${LBL}" y="${yy + 5}">${esc(p.name)}</text></g>`,
    );
  }
  const dsText = (name: string, yy: number) => {
    const ls = compact ? wrapName(name) : [name];
    return `<text class="dn" x="${XL - 14}" y="${f1(yy + 5 + (ls.length > 1 ? -7.5 : 0))}">${ls.map((t, i) => `<tspan x="${XL - 14}"${i ? ' dy="15"' : ""}>${esc(t)}</tspan>`).join("")}</text>`;
  };
  for (const d of input.dsets) {
    const yy = g.ds[d.id];
    const dh = compact && wrapName(d.name).length > 1 ? 32 : 24;
    const label = `${d.name}, dataset, ${d.role === "pub" ? "published by" : "read by"} ${P.get(d.proj)?.name}`;
    nodes.push(
      `<g ${nodeAttrs(`d:${d.id}`, label)} data-y="${f1(yy)}"><rect class="hit" x="28" y="${f1(yy - dh / 2)}" width="${XL - 28 + 18}" height="${dh}"/><rect class="ring" x="30" y="${f1(yy - dh / 2 - 1)}" width="${XL - 30 + 14}" height="${dh + 2}" rx="5"/><rect class="dsq${d.role === "pub" ? " fill" : ""}" x="${XL - 4.5}" y="${f1(yy - 4.5)}" width="9" height="9"/>${dsText(d.name, yy)}</g>`,
    );
  }

  let lib = `<text class="hd" x="${XT - 8}" y="108" style="font-weight:600">Libraries</text><text class="hd sm" x="${CNT}" y="108" text-anchor="end">merged PRs</text>${DATE ? `<text class="hd sm" x="${DATE}" y="108">last merged</text>` : ""}`;
  for (const f of input.families) {
    const fy = g.famY[f];
    lib += `<text class="fh" x="${XT - 8}" y="${fy.y + 5}">${esc(f)}<tspan class="fs">  ${plural(fy.n, "library", "libraries")} · ${fy.prs} PRs</tspan></text><path d="M${XT - 8} ${fy.y + 15}H${W - 28}" stroke="var(--sm-rule)" stroke-width="1"/>`;
  }
  for (const id of g.libOrder) {
    const l = L.get(id);
    if (!l) continue;
    const ly = g.lyOf[id];
    const n = l.prs.length;
    const latest = l.prs[n - 1]?.d;
    const ch = Math.max(9, g.cap[id] ?? 0);
    const label = `${l.name}, library, ${n ? `${plural(n, "merged pull request")}, last merged ${latest}` : "tested only, no merged pull requests of mine"}`;
    lib += `<g ${nodeAttrs(`l:${id}`, label)} data-y="${f1(ly)}"><rect class="hit" x="${XT - 12}" y="${ly - LP / 2}" width="${W - 28 - XT + 12}" height="${LP}"/><rect class="ring" x="${XT - 10}" y="${ly - LP / 2 + 1}" width="${W - 28 - XT + 8}" height="${LP - 2}" rx="5"/><rect class="cap-r" x="${XT - 3}" y="${f1(ly - ch / 2)}" width="6" height="${f1(ch)}" rx="3"/><text class="ln" x="${TX}" y="${ly + 5}">${esc(l.name)}</text><text class="rc" x="${CNT}" y="${ly + 4.5}">${n || "–"}</text>${DATE ? `<text class="rd" x="${DATE}" y="${ly + 4.5}">${latest ?? "–"}</text>` : ""}</g>`;
  }

  const conn = pin?.[0] === "p" ? connectorPath(XS, g.stY[pin.slice(2)], g.dock.top) : null;
  const labels = pin?.[0] === "p" ? (g.labels[pin.slice(2)] ?? []) : [];
  return `<defs></defs><rect id="sm-ground${sfx}" width="${W}" height="${g.H}" fill="transparent"/><g id="gGlow${sfx}">${glow.join("")}</g><g id="gGround${sfx}">${ground.join("")}</g><g id="gCase${sfx}">${casing.join("")}</g><g id="gLit${sfx}">${lit.join("")}</g><g id="gLab${sfx}">${labels.map((q) => `<text class="ll" x="${q.x}" y="${q.y}">${RELATION_NAMES[q.kind as EdgeKind].toLowerCase()} ${q.n}</text>`).join("")}</g><g id="gSpine${sfx}">${spine.join("")}</g><g id="gLanes${sfx}">${lanes}</g><g id="gConn${sfx}">${conn ? `<path d="${conn.d}" class="conn"/><circle cx="${conn.x}" cy="${conn.top}" r="3" class="cdot"/>` : ""}</g><g id="gNodes${sfx}">${nodes.join("")}</g><g id="gLibCol${sfx}">${lib}</g>`;
}

/** What the figure's text equivalent says to a screen reader, before the table. */
export function summary(m: Model) {
  const { input } = m;
  return (
    `System map of Simon van Lierde's work. ${input.projects.length} projects sit along a vertical line of ${input.stages.length} stages: ` +
    input.stages
      .map(
        (s) =>
          `${s.label}: ${m
            .projectsOf(s.id)
            .map((p) => p.name)
            .join(", ")}`,
      )
      .join("; ") +
    `. Datasets sit on the left, ${input.dsets.filter((d) => d.role === "read").length} read and ${input.dsets.filter((d) => d.role === "pub").length} published. ${input.libs.length} libraries sit on the right, grouped in ${input.families.length} families. Each line is one change I got merged into an open-source library, or one library a project is tested against. ${m.totals.prs} merged pull requests went to the libraries, ${m.totals.tied} through a project and ${m.totals.untied} on my own. You can group the lines by: ${m.shown.map((s) => SET_NAMES[s].toLowerCase()).join(", ")}. A table with the same data follows the figure.`
  );
}

/** The relation chips drop the preposition so the row of tabs, chips and key fits the frame; the card keeps the full words. */
const CHIP_TEXT: Record<string, string> = { checks: "Tested", improves: "Contributed" };
const chip = (m: Model, set: SetId, i: number, pin: string | null) => {
  const r = m.offered(set)[i];
  const text = set === "relation" ? (CHIP_TEXT[r.id] ?? r.label) : r.label;
  return `<button type="button" class="chip" data-r="${esc(r.id)}"${set === "relation" ? ` aria-label="${esc(r.label)}"` : ""} aria-pressed="${pin === `r:${set}|${r.id}`}" style="--cc:${r.color}">${set === "kind" ? glyph(r.id, r.label, 15) : "<u></u>"}<span class="cl2" title="${esc(r.label)}">${esc(text)}</span></button>`;
};
/** The set tabs and, for every set, its route chips; the script shows the chips of the chosen set. */
export function controls(m: Model, pin: string | null, phone = false) {
  const tabs = m.shown
    .map(
      (s) =>
        `<button type="button" class="set" data-set="${s}" aria-pressed="${s === "relation"}">${SET_NAMES[s]}</button>`,
    )
    .join("");
  const chips = m.shown
    .map(
      (s) =>
        `<div class="chips${s === "relation" ? "" : " off"}" role="group" aria-label="${SET_NAMES[s]}" data-chips="${s}">${m
          .offered(s)
          .map((_, i) => chip(m, s, i, pin))
          .join("")}</div>`,
    )
    .join("");
  return phone
    ? `<div class="sets" role="group" aria-label="Group the lines by">${tabs}</div>${chips}`
    : `<span class="cl">Show</span><div class="setg" role="group" aria-label="Group the lines by">${tabs}</div><i></i>${chips}`;
}
/** The same data as tables: projects, libraries, datasets. */
export function twin(m: Model) {
  // The spaces between cells keep the words apart in the search index. A table does not draw them.
  const t = (cap: string, head: string[], rows: string[][]) =>
    `<table><caption>${cap}</caption> <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join(" ")}</tr></thead> <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
  const names = (es: Edge[], f: (e: Edge) => string) => es.map(f).join(", ") || "–";
  const a = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
  const pr = m.input.projects.map((p) => {
    const es = m.E.filter((e) => e.src === `p:${p.id}`);
    return [
      a(`/projects/${p.id}/`, p.name),
      esc(m.ST.get(p.stage)?.label ?? ""),
      esc(m.kindLabel(p.kind)),
      p.version && p.released
        ? `${esc(p.version)}, ${p.released}`
        : p.firstRelease
          ? `first release ${p.firstRelease}`
          : "no release",
      esc(
        names(
          es.filter((e) => e.kind === "checks"),
          (e) => m.nameOf(e.dst) ?? "",
        ),
      ),
      esc(
        names(
          es.filter((e) => e.kind === "improves"),
          (e) => `${m.nameOf(e.dst)} (${e.n})`,
        ),
      ),
      esc(
        names(
          es.filter((e) => e.ds),
          (e) => m.nameOf(e.dst) ?? "",
        ),
      ),
      esc(
        names(
          es.filter((e) => e.pp),
          (e) => m.nameOf(e.dst) ?? "",
        ),
      ),
    ];
  });
  const lb = m.input.libs.map((l) => {
    const n = l.prs.length;
    return [
      a(l.url, l.name),
      esc(l.family),
      String(n),
      l.prs[n - 1]?.d ?? "–",
      String(l.prs.filter((x) => !x.via).length),
      esc(
        names(
          m.E.filter((e) => e.dst === `l:${l.id}` && (e.src[0] === "p" || e.src[0] === "s")),
          (e) => `${m.nameOf(e.src)} ${e.kind === "checks" ? "tested against" : `contributed to (${e.n})`}`,
        ),
      ),
    ];
  });
  const ds = m.input.dsets.map((d) => [
    d.url ? a(d.url, d.name) : esc(d.name),
    d.role === "pub" ? "published" : "read",
    esc(m.P.get(d.proj)?.name ?? ""),
  ]);
  return (
    t(
      "Projects",
      [
        "Project",
        "Stage",
        "Work type",
        "Latest release",
        "Tested against",
        "Contributed to (PRs)",
        "Datasets",
        "Reads projects",
      ],
      pr,
    ) +
    t("Libraries", ["Library", "Family", "Merged PRs", "Last merged", "Merged on my own", "Projects and stages"], lb) +
    t("Datasets", ["Dataset", "Role", "Project"], ds)
  );
}

/** The phone's stage list: stations in a spine, the selected station's libraries in two outlined groups. */
export function renderPhone(m: Model, pin: string | null) {
  const { input, E, L } = m;
  const { nS, nc } = m.litOf(pin);
  const via =
    pin?.[0] === "p" ? pin : pin?.[0] === "l" ? (E.find((e) => e.dst === pin && e.src[0] === "p")?.src ?? null) : null;
  const openStage = (s: string) => !!pin && m.stageOf(pin[0] === "l" && via ? via : pin) === s;
  const cell = (id: string, rel: string, n: number) => {
    const l = L.get(id);
    const latest = l?.prs.at(-1)?.d;
    return `<li><button type="button" class="lb node${nS.has(`l:${id}`) ? " lit" : ""}${pin === `l:${id}` ? " sel" : ""}" data-k="l:${esc(id)}" aria-pressed="${pin === `l:${id}`}" aria-description="${esc(`library, ${l?.prs.length ? plural(l.prs.length, "merged pull request") : "tested only"}`)}"><span class="l1">${esc(l?.name ?? "")}</span><span class="l2">${rel === "improves" ? `${plural(n, "PR")} · ` : ""}${latest ?? "–"}</span></button></li>`;
  };
  const loop = (kind: "checks" | "improves", es: typeof E, n: number, hidden: boolean) =>
    `<div class="loop ${kind}" data-loop="${kind}"${hidden ? " hidden" : ""}><span class="lt">${RELATION_NAMES[kind]} ${n}</span><ul>${es.map((e) => cell(e.dst.slice(2), kind, e.n)).join("")}</ul></div>`;
  // A stage's own PRs to libraries no project of mine is tied to: not a station's loop, so it has no connector from the
  // spine and is grey unless the stage or one of its libraries is selected.
  const directLoop = (stage: string, es: typeof E, n: number) => {
    const lit = pin === `s:${stage}` || es.some((e) => e.dst === pin);
    return `<div class="loop improves direct${lit ? " lit" : ""}" data-loop="direct" role="group" aria-label="${esc(`Contributed to ${n}, on my own`)}"><span class="lt" aria-hidden="true">Contributed to ${n} · on my own</span><ul>${es.map((e) => cell(e.dst.slice(2), "improves", e.n)).join("")}</ul></div>`;
  };
  // A dataset row sits in the station of the project that reads or publishes it.
  const dsList = (proj: string, name: string) => {
    const ds = input.dsets.filter((d) => d.proj === proj);
    return ds.length
      ? `<ul class="dsl" aria-label="${esc(`Datasets of ${name}`)}">${ds.map((d) => `<li><button type="button" class="db node${nS.has(`d:${d.id}`) ? " lit" : ""}${pin === `d:${d.id}` ? " sel" : ""}" data-k="d:${esc(d.id)}" aria-pressed="${pin === `d:${d.id}`}"><i></i>${esc(d.name)}<span class="meta">${d.role === "pub" ? "published" : "read"}</span></button></li>`).join("")}</ul>`
      : "";
  };
  return input.stages
    .map((s) => {
      const ps = m.projectsOf(s.id);
      const dsl = input.dsets.filter((d) => d.stage === s.id);
      const dir = E.filter((e) => e.src === `s:${s.id}`);
      const dn = dir.reduce((a, e) => a + e.n, 0);
      const open = openStage(s.id);
      const sum = [
        plural(ps.length, "project"),
        dsl.length ? plural(dsl.length, "dataset") : "",
        dn ? `${plural(dn, "PR")} to libraries on my own` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      let h = "";
      for (const p of ps) {
        const es = E.filter((e) => e.src === `p:${p.id}` && e.dst[0] === "l");
        const nl = new Set(es.map((e) => e.dst)).size;
        const ck = es.filter((e) => e.kind === "checks");
        const im = es.filter((e) => e.kind === "improves");
        const here = pin !== null && via === `p:${p.id}`;
        h += `<div class="stn${here ? " here" : ""}" data-stn="p:${esc(p.id)}"><button type="button" class="pb node${nS.has(`p:${p.id}`) ? " lit" : ""}${pin === `p:${p.id}` ? " sel" : ""}" data-k="p:${esc(p.id)}" aria-pressed="${pin === `p:${p.id}`}" aria-description="${esc(more(m, `p:${p.id}`, pAria(m, p.id)))}"${lc(nc.get(`p:${p.id}`))}><span class="dc"><svg viewBox="-8 -8 16 16" aria-hidden="true">${glyphPaths(p.kind)}</svg></span><span class="nm">${esc(p.name)}</span>${nl ? `<span class="meta">${plural(nl, "library", "libraries")}</span>` : ""}</button>${dsList(p.id, p.name)}${ck.length ? loop("checks", ck, ck.length, !here) : ""}${
          im.length
            ? loop(
                "improves",
                im,
                im.reduce((a, e) => a + e.n, 0),
                !here,
              )
            : ""
        }</div>`;
      }
      if (dir.length) h += directLoop(s.id, dir, dn);
      return `<section class="grp" data-g="${s.id}"><h2><button type="button" class="gh" aria-expanded="${open}" aria-controls="gb-${s.id}" data-k="s:${s.id}"><span class="gbar"></span><span class="gt"><b>${esc(s.label)}</b><span>${esc(sum)}</span></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></h2><div class="gbody" id="gb-${s.id}"${open ? "" : " hidden"}>${h}</div></section>`;
    })
    .join("");
}

export { card, dockHtml, restHtml, sheetHtml };
