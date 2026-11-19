// Layout of the home figure, computed at build time. Coordinates are in the figure's 1440px-wide
// space. The spine of stages and stations runs down the middle, datasets sit to its left, and the
// library column to its right. Each edge is routed along a fixed vertical channel with rounded
// corners, so no layout runs in the browser.
import { dockNeed } from "./systemCards.ts";
import type { Edge, Model } from "./systemModel.ts";

/** Horizontal frame of the figure: the full one is 1440px wide, the compact one fits screens from 1120 to 1389px. */
export interface Frame {
  W: number;
  /** The spine of stages and stations. */
  XS: number;
  LBL: number;
  /** Where the lines leave the spine. */
  PORTX: number;
  /** Library column: its edge, its names and its right-aligned counts. */
  XT: number;
  TX: number;
  CNT: number;
  /** The last-merged date column; the compact frame leaves it to the card. */
  DATE: number | null;
  /** Dataset rail. */
  XL: number;
  compact: boolean;
}
/** The full frame's dock, caption included. */
const FULL_DOCK_H = 166;
export const FULL: Frame = {
  W: 1440,
  XS: 470,
  LBL: 526,
  PORTX: 732,
  XT: 1074,
  TX: 1090,
  CNT: 1326,
  DATE: 1338,
  XL: 374,
  compact: false,
};
export const COMPACT: Frame = {
  W: 1100,
  XS: 272,
  LBL: 328,
  PORTX: 534,
  XT: 796,
  TX: 812,
  CNT: 1068,
  DATE: null,
  XL: 192,
  compact: true,
};
export const { W, XS, LBL, PORTX, XT, TX, CNT, DATE, XL } = FULL;
/** A dataset name on two lines when it is long, for the compact frame's narrow label column. */
export const wrapName = (name: string, max = 21) => {
  if (name.length <= max) return [name];
  const mid = name.length / 2;
  const cut = [...name.matchAll(/ /g)]
    .map((m) => m.index as number)
    .sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
  return cut === undefined ? [name] : [name.slice(0, cut), name.slice(cut + 1)];
};
export const PIT = 24; // station pitch, also the height of a hit area
export const LP = 25; // library row pitch
const LANEP = 6;
const Y0 = 190;
const GAPS = 24;
const LIBTOP = 126;
const PP = 2.2; // one hairline per merged PR, pitch in px
const RR = 28; // trunk corner radius
const FAN = 30; // run of a stage's lines from its port to their slots

const f1 = (n: number) => +n.toFixed(1);
type Pt = [number, number, number?];

/** Polyline with quarter-curve corners of radius r (or the point's own third value), tangents continuous. */
function rpath(pts: Pt[], r = 8) {
  const p = pts.filter((q, i) => i === 0 || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 0.01);
  let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1, rr] = p[i];
    const [x2, y2] = p[i + 1];
    const l1 = Math.hypot(x1 - x0, y1 - y0);
    const l2 = Math.hypot(x2 - x1, y2 - y1);
    const t = Math.min(rr ?? r, l1 / 2, l2 / 2);
    const u1 = [(x1 - x0) / l1, (y1 - y0) / l1];
    const u2 = [(x2 - x1) / l2, (y2 - y1) / l2];
    const k = t * 0.4477;
    d += `L${f1(x1 - u1[0] * t)} ${f1(y1 - u1[1] * t)}C${f1(x1 - u1[0] * k)} ${f1(y1 - u1[1] * k)} ${f1(x1 + u2[0] * k)} ${f1(y1 + u2[1] * k)} ${f1(x1 + u2[0] * t)} ${f1(y1 + u2[1] * t)}`;
  }
  const l = p[p.length - 1];
  return `${d}L${f1(l[0])} ${f1(l[1])}`;
}
/** S-curve with level ends. */
const sBump = (xa: number, ya: number, xb: number, yb: number) =>
  `C${f1((xa + xb) / 2)} ${f1(ya)} ${f1((xa + xb) / 2)} ${f1(yb)} ${f1(xb)} ${f1(yb)}`;

interface Item {
  y0: number;
  h: number;
  y: number;
}
/** Pushes overlapping items apart around their wanted centres. */
function spread<T extends Item>(items: T[], gap: number) {
  const its = [...items].sort((a, b) => a.y0 - b.y0);
  type Cl = { m: T[]; off: number[]; h: number; top: number };
  const place = (c: Cl) => {
    let o = 0;
    c.off = c.m.map((m, i) => {
      if (i) o += c.m[i - 1].h / 2 + gap + m.h / 2;
      return o;
    });
    c.h = o + (c.m[0].h + c.m[c.m.length - 1].h) / 2;
    const ideal = c.m.map((m, i) => m.y0 - c.off[i]);
    c.top = ideal.reduce((a, b) => a + b, 0) / ideal.length - c.m[0].h / 2;
  };
  const cl: Cl[] = its.map((it) => ({ m: [it], off: [0], h: it.h, top: it.y0 - it.h / 2 }));
  cl.forEach(place);
  for (let again = true; again; ) {
    again = false;
    for (let i = 1; i < cl.length; i++)
      if (cl[i - 1].top + cl[i - 1].h + gap > cl[i].top) {
        cl[i - 1].m.push(...cl[i].m);
        place(cl[i - 1]);
        cl.splice(i, 1);
        again = true;
        break;
      }
  }
  for (const c of cl)
    c.m.forEach((m, i) => {
      m.y = c.top + c.m[0].h / 2 + c.off[i];
    });
}

export interface Flow {
  key: string;
  src: string;
  kind: Edge["kind"];
  fam: string;
  br: (Edge & { ty: number; dp: string; ap: string; j0: number; xa: number })[];
  m: number;
  slot: number;
  ly: number;
  sy: number;
  yf: number;
  up: boolean;
  xc: number;
  xt: number;
  /** Shared trunk of a project's checks into one family; its edges branch from the end of it. */
  dt: string | null;
  /** At rest a stage's direct PRs into one family draw as this single line, with the count at the port. */
  rt: string | null;
  cn: { x: number; y: number; w: number; n: number } | null;
  /** Where the lines of a stage's direct PRs leave: the stage head's own port, not a station's row. */
  py: number;
}
export interface Port {
  key: string;
  y: number;
  h: number;
  rowY: number;
  rank: number;
  stub: string;
}
export interface Box {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Lane {
  set: string;
  route: string;
  x: number;
  y0: number;
  y1: number;
  dots: number[];
}

export function layout(model: Model, k: Frame = FULL) {
  const { XS, LBL, PORTX, XT, TX, DATE, XL } = k;
  const LANE0 = XS + 17;
  const XE = XT - 4;
  const { input, E, L, P, DS } = model;
  const stageProjects = model.projectsOf;
  const hdrY: Record<string, number> = {};
  const stY: Record<string, number> = {};
  let y = Y0;
  for (const s of input.stages) {
    hdrY[s.id] = y;
    const ps = stageProjects(s.id);
    for (const [i, p] of ps.entries()) stY[p.id] = y + PIT * (i + 1);
    y = (ps.length ? stY[ps.at(-1)?.id as string] : y) + GAPS;
  }
  const spineEnd = Math.max(Y0, ...Object.values(stY)) + 16;
  const rowOf = (key: string) => (key[0] === "p" ? stY[key.slice(2)] : hdrY[key.slice(2)]);

  // libraries, family by family, ranked by merged PRs and then name; the families keep the stage order
  const lyOf: Record<string, number> = {};
  const famY: Record<string, { y: number; n: number; prs: number }> = {};
  const libOrder: string[] = [];
  let t = LIBTOP;
  for (const f of input.families) {
    const ls = input.libs
      .filter((l) => l.family === f)
      .sort((a, b) => b.prs.length - a.prs.length || a.name.localeCompare(b.name));
    famY[f] = { y: t, n: ls.length, prs: ls.reduce((s, l) => s + l.prs.length, 0) };
    t += 22;
    for (const l of ls) {
      lyOf[l.id] = t + LP / 2;
      libOrder.push(l.id);
      t += LP;
    }
    t += 16;
  }
  const libBottom = t - 16;

  // flows: the edges of one source, one relation and one family share a trunk and fan out inside the family
  type Br = Flow["br"][number];
  const flows: Flow[] = [];
  const byKey = new Map<string, Flow>();
  for (const e of E.filter((x) => x.dst[0] === "l")) {
    const fam = (L.get(e.dst.slice(2)) as { family: string }).family;
    const k = `${e.src}|${e.kind}|${fam}`;
    let f = byKey.get(k);
    if (!f) {
      f = {
        key: k,
        src: e.src,
        kind: e.kind,
        fam,
        br: [],
        m: 0,
        slot: 0,
        ly: 0,
        sy: 0,
        yf: 0,
        up: false,
        xc: 0,
        xt: 0,
        dt: null,
        rt: null,
        cn: null,
        py: 0,
      };
      byKey.set(k, f);
      flows.push(f);
    }
    f.br.push({ ...e, ty: 0, dp: "", ap: "", j0: 0, xa: 0 });
  }
  const edgeFlow = new Map<string, Flow>();
  for (const f of flows) {
    for (const e of f.br) edgeFlow.set(e.id, f);
    f.br.sort((a, b) => lyOf[a.dst.slice(2)] - lyOf[b.dst.slice(2)]);
    f.m = f.kind === "checks" ? 1 : f.br.reduce((s, e) => s + e.n, 0);
    f.slot = f.kind === "checks" ? 3.4 : f.m * PP + 1.2;
    f.ly = f.br.reduce((s, e) => s + lyOf[e.dst.slice(2)], 0) / f.br.length;
  }
  const out = new Map<string, Flow[]>();
  for (const f of flows) out.set(f.src, [...(out.get(f.src) ?? []), f]);
  const plist = [...out].map(([key, fs]) => {
    const rowY = rowOf(key);
    fs.sort((a, b) => a.ly - b.ly);
    return { key, fs, rowY, y0: rowY + 10, h: Math.max(14, fs.reduce((s, f) => s + f.slot, 0) + 3), y: 0, rank: 0 };
  });
  spread(plist, 8);
  plist.forEach((p, i) => {
    p.rank = i;
  });
  for (const p of plist) {
    let c = p.y - p.h / 2 + 1.5;
    for (const f of p.fs) {
      f.sy = c + f.slot / 2;
      c += f.slot;
    }
  }
  // each library's inbound edges stack along its capsule
  const inb = new Map<string, Br[]>();
  for (const f of flows) for (const e of f.br) inb.set(e.dst, [...(inb.get(e.dst) ?? []), e]);
  const cap: Record<string, number> = {};
  for (const [k, es] of inb) {
    es.sort((a, b) => (edgeFlow.get(a.id) as Flow).sy - (edgeFlow.get(b.id) as Flow).sy);
    const tot = es.reduce((s, e) => s + (e.kind === "improves" ? e.n * PP + 1.2 : 3.4), 0);
    let c = lyOf[k.slice(2)] - tot / 2;
    for (const e of es) {
      const sl = e.kind === "improves" ? e.n * PP + 1.2 : 3.4;
      e.ty = c + sl / 2;
      c += sl;
    }
    cap[k.slice(2)] = tot;
  }

  // routing: a trunk in a fixed vertical channel, rounded corners, 45 degree fans only inside the family
  const lines = (f: Flow) => (f.kind === "checks" ? 1 : f.m);
  for (const f of flows) {
    f.yf = f.br.reduce((s, e) => s + e.ty, 0) / f.br.length;
    f.up = f.yf < f.sy - 0.5;
  }
  let cx = PORTX + 82;
  const span = (f: Flow) => (lines(f) - 1) * PP;
  for (const fam of input.families) {
    const arr = flows.filter((f) => f.fam === fam);
    const up = arr.filter((f) => f.up).sort((a, b) => a.sy - b.sy);
    const down = arr.filter((f) => !f.up).sort((a, b) => b.sy - a.sy);
    for (const f of [...up, ...down]) {
      cx += span(f) / 2 + 2.5;
      f.xc = cx;
      cx += span(f) / 2 + 2.5;
    }
    cx += 12;
  }
  const room = XE - 70 - PORTX - 82;
  const over = cx - (PORTX + 82) - room; // squeeze the channels when a very full family needs more than the corridor
  if (over > 0) {
    const k = 1 - over / (cx - PORTX - 24);
    for (const f of flows) f.xc = PORTX + 82 + (f.xc - PORTX - 82) * k;
  }
  for (const f of flows) {
    let j = 0;
    const wide = span(f) / 2 + 62;
    for (const e of f.br) {
      const first = f.kind === "checks" ? 0 : (-(e.n - 1) / 2) * PP;
      const dyb = e.ty + first - (f.yf + (f.kind === "checks" ? 0 : (j - (f.m - 1) / 2) * PP));
      e.xa = Math.max(f.xc + wide, XE - 6 - Math.min(150, Math.max(40, 1.3 * Math.abs(dyb) + 20)));
      e.j0 = j;
      j += e.n;
    }
    f.xt = Math.min(...f.br.map((e) => e.xa));
  }
  for (const f of flows) {
    const s = f.up ? 1 : -1;
    const trunkShared = f.kind === "checks" && f.br.length > 1;
    const direct = f.src[0] === "s";
    f.py = direct ? rowOf(f.src) + 10 : f.sy;
    // a stage's lines fan out from the point of its own port, over FAN px, into their slots
    const x0 = PORTX + 2.5 + (direct ? FAN : 0);
    const trunkD = (o: number, endX: number) => {
      const y0 = f.sy + o;
      const y1 = f.yf + o;
      let d: string;
      if (Math.abs(y1 - y0) < 0.4) d = `M${f1(x0)} ${f1(y0)}L${f1(endX)} ${f1(y1)}`;
      else if (Math.abs(f.yf - f.sy) < 2 * RR + 8) {
        const h = Math.min(56, Math.abs(y1 - y0) * 0.7 + 26, f.xc - x0 - 4);
        d = `M${f1(x0)} ${f1(y0)}L${f1(f.xc - h)} ${f1(y0)}${sBump(f.xc - h, y0, f.xc + h, y1)}L${f1(endX)} ${f1(y1)}`;
      } else
        d = rpath([
          [x0, y0],
          [f.xc + s * o, y0, RR + s * o],
          [f.xc + s * o, y1, RR - s * o],
          [endX, y1],
        ]);
      const px = PORTX + 2.5;
      return direct ? d.replace(/^M[^L]*/, `M${px} ${f1(f.py)}${sBump(px, f.py, x0, y0)}`) : d;
    };
    f.dt = trunkShared ? trunkD(0, f.xt) : null;
    f.rt = direct ? trunkD(0, f.xt) : null;
    for (const e of f.br) {
      let d = "";
      for (let l = 0; l < (f.kind === "checks" ? 1 : e.n); l++) {
        const oj = f.kind === "checks" ? 0 : (e.j0 + l - (f.m - 1) / 2) * PP;
        const ol = f.kind === "checks" ? 0 : (l - (e.n - 1) / 2) * PP;
        const y1 = f.yf + oj;
        const ty = e.ty + ol;
        const head = trunkShared ? `M${f1(f.xt)} ${f1(y1)}` : trunkD(oj, e.xa);
        d +=
          Math.abs(ty - y1) < 0.4
            ? `${head}L${XE} ${f1(ty)}`
            : `${head}L${f1(e.xa)} ${f1(y1)}${sBump(e.xa, y1, XE - 6, ty)}L${XE} ${f1(ty)}`;
      }
      e.dp = d;
      if (direct) {
        const head = `M${f1(f.xt)} ${f1(f.yf)}`;
        e.ap =
          Math.abs(e.ty - f.yf) < 0.4
            ? `${head}L${XE} ${f1(e.ty)}`
            : `${head}L${f1(e.xa)} ${f1(f.yf)}${sBump(e.xa, f.yf, XE - 6, e.ty)}L${XE} ${f1(e.ty)}`;
      }
    }
  }

  // The count of each rest-state trunk, on its own horizontal run past the fan, above the line (below it when another
  // trunk of the same stage runs just above), at the first place no other line or label crosses.
  const others = flows.flatMap((f) => [
    ...(f.dt ? [{ flow: f.key, pts: sample(f.dt) }] : []),
    ...(f.rt ? [{ flow: f.key, pts: sample(f.rt) }] : []),
    ...f.br.flatMap((e) => (f.rt ? [e.ap] : e.dp.split(/(?=M)/)).map((d) => ({ flow: f.key, pts: sample(d) }))),
  ]);
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const hit = (b: { x: number; y: number; w: number; h: number }, key: string) =>
    others.some(
      (o) =>
        o.flow !== key &&
        o.pts.some((q, i) => {
          if (!i) return false;
          const [a, c] = [o.pts[i - 1], q];
          for (let t = 0; t <= 1; t += 0.1) {
            const px = a[0] + (c[0] - a[0]) * t;
            const py = a[1] + (c[1] - a[1]) * t;
            if (px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h) return true;
          }
          return false;
        }),
    ) || placed.some((q) => b.x < q.x + q.w && q.x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h);
  for (const f of flows.filter((x) => x.rt)) {
    const below = flows.some((o) => o !== f && o.src === f.src && o.sy < f.sy && f.sy - o.sy < 16);
    const w = Math.ceil((String(f.m).length + (f.m === 1 ? 3 : 4)) * 7.4);
    const by = below ? f.sy + 15 : f.sy - 4;
    const near = Math.abs(f.yf - f.sy) < 2 * RR + 8;
    const runEnd = f.xc - (near ? Math.min(56, Math.abs(f.yf - f.sy) * 0.7 + 26) : RR) - 4;
    let best: { x: number; y: number; w: number; h: number } | null = null;
    for (let x = PORTX + 2.5 + FAN + 8; x + w <= runEnd; x += 4) {
      const box = { x, y: by - 10, w, h: 13 };
      if (!hit(box, f.key)) {
        best = box;
        break;
      }
    }
    // no clear place on the run: the first spot past the fan, which a test then flags
    best ??= { x: PORTX + 2.5 + FAN + 8, y: by - 10, w, h: 13 };
    placed.push(best);
    f.cn = { x: f1(best.x), y: f1(by), w, n: f.m };
  }

  // ports and the short stubs from a station to its port
  const ports: Port[] = plist.map((p) => {
    const isP = p.key[0] === "p";
    const x0 = isP ? XS + 9 : XS + 3;
    const y10 = p.rowY + 10;
    const ex = PORTX - 58;
    // a stage's port sits under its own head: its lines fan out of that one point
    const [py, ph] = isP ? [p.y, p.h] : [y10, 14];
    const stub =
      `M${x0} ${p.rowY}C${x0 + 9} ${p.rowY} ${x0 + 3} ${y10} ${x0 + 14} ${y10}` +
      (Math.abs(py - y10) < 1 ? `L${PORTX} ${f1(py)}` : `L${ex} ${y10}${sBump(ex, y10, PORTX, py)}`);
    return { key: p.key, y: py, h: ph, rowY: p.rowY, rank: p.rank, stub };
  });

  // datasets sit beside their station, on the rail to its left
  const paths = new Map<string, string>();
  for (const f of flows) for (const e of f.br) paths.set(e.id, e.dp);
  const by = new Map<string, typeof input.dsets>();
  for (const d of input.dsets) by.set(d.proj, [...(by.get(d.proj) ?? []), d]);
  type DsIt = Item & { d: (typeof input.dsets)[number]; sy: number };
  const its: DsIt[] = [];
  for (const [pid, arr] of by) {
    arr.sort((a, b) => (a.role === "read" ? -1 : 1) - (b.role === "read" ? -1 : 1));
    for (const [i, d] of arr.entries())
      its.push({
        d,
        y0: stY[pid] + (i - (arr.length - 1) / 2) * 24 + (k.compact ? 14 : 0), // compact: clear of the "Data cycle" heading
        h: k.compact && wrapName(d.name).length > 1 ? 28 : 14,
        y: 0,
        sy: stY[pid] + (arr.length > 1 ? (i - (arr.length - 1) / 2) * 5 : 0),
      });
  }
  spread(its, 11);
  const ds: Record<string, number> = {};
  for (const q of its) {
    ds[q.d.id] = q.y;
    const x1 = XS - 11;
    const xw = x1 - 14;
    paths.set(
      `w|${q.d.id}`,
      Math.abs(q.y - q.sy) < 0.4
        ? `M${x1} ${f1(q.sy)}L${XL + 4} ${f1(q.y)}`
        : `M${x1} ${f1(q.sy)}L${xw} ${f1(q.sy)}${sBump(xw, q.sy, XL + 4, q.y)}`,
    );
  }
  for (const e of E.filter((x) => x.pp)) {
    const a = stY[e.src.slice(2)];
    const b = stY[e.dst.slice(2)];
    paths.set(e.id, `M${XS - 10} ${a + 2}C${XS - 24} ${a + 2} ${XS - 25} ${b - 2} ${XS - 11} ${b - 2}`);
  }
  const wingBottom = Math.max(0, ...Object.values(ds)) + 10;

  // lane columns beside the spine, one per route of each shown set
  const lanes: Lane[] = [];
  for (const set of model.shown)
    model.offered(set).forEach((r, i) => {
      const ys = [...r.projs.map((p) => stY[p]), ...r.stages.map((s) => hdrY[s])].filter(Boolean);
      if (ys.length)
        lanes.push({
          set,
          route: `${set}|${r.id}`,
          x: LANE0 + i * LANEP,
          y0: Math.min(...ys),
          y1: Math.max(...ys),
          dots: ys,
        });
    });

  // where the lit project's route names itself: just right of its port, above or below the line
  const labels: Record<string, { kind: string; n: number; x: number; y: number }[]> = {};
  for (const [pk, fs] of out) {
    if (pk[0] !== "p") continue;
    const ls = (["improves", "checks"] as const)
      .map((kind) => {
        const ff = fs.filter((f) => f.kind === kind).sort((a, b) => a.sy - b.sy);
        if (!ff.length) return null;
        const n = ff.reduce((s, f) => s + (kind === "checks" ? f.br.length : f.m), 0);
        const d = ff[0].dt ?? ff[0].br[0].dp;
        const m = d.match(/^M([\d.-]+) ([\d.-]+)/) as RegExpMatchArray;
        return { kind, n, x: +m[1], y: +m[2] };
      })
      .filter((q): q is NonNullable<typeof q> => !!q)
      .sort((a, b) => a.y - b.y);
    labels[pk.slice(2)] = ls.map((q, i) => ({
      kind: q.kind,
      n: q.n,
      x: f1(q.x + 10),
      y: f1(i === 0 ? q.y - 6 : q.y + 16),
    }));
  }

  const dockTop = Math.max(spineEnd + 18, wingBottom + 10);
  // The dock stops left of the lines that pass beside it (nothing is drawn below the library column).
  let mx = XT - 8 - 12;
  const all = [...paths.values(), ...flows.flatMap((f) => (f.dt ? [f.dt] : [])), ...ports.map((p) => p.stub)];
  for (const d of all)
    for (const [x, yy] of sample(d)) if (yy > dockTop - 6 && yy < libBottom + 30 && x > XS + 20 && x < mx) mx = x;
  const dockW = Math.max(600, Math.round(mx - 14 - 28));
  // full: one fixed box, which a test checks every card against; compact: the tallest card's need, with the caption and count line under it
  const dockH = k.compact ? dockNeed(model, dockW) : FULL_DOCK_H;
  const H = Math.max(900, dockTop + dockH + 30, libBottom + 80);
  const dock = { top: dockTop, height: H - 30 - dockTop, width: dockW };

  // text boxes, for the overlap test
  const boxes: Box[] = [];
  const text = (key: string, x: number, yy: number, str: string, size: number, anchor: "start" | "end" = "start") => {
    const w = str.length * size * 0.52;
    boxes.push({ key, x: anchor === "end" ? x - w : x, y: yy - size * 0.8, w, h: size });
  };
  for (const s of input.stages) {
    const direct = flows.filter((f) => f.src === `s:${s.id}`).reduce((a, f) => a + f.m, 0);
    text(
      `s:${s.id}`,
      LBL,
      hdrY[s.id] + 5,
      `${s.n < input.stages.length ? `${s.n}  ` : ""}${s.label}${direct ? `  ${direct} PRs` : ""}`,
      15,
    );
  }
  for (const p of input.projects) text(`p:${p.id}`, LBL, stY[p.id] + 5, p.name, 15);
  for (const d of input.dsets) {
    const ls = k.compact ? wrapName(d.name) : [d.name];
    for (const [i, line] of ls.entries())
      text(`d:${d.id}:${i}`, XL - 14, ds[d.id] + 5 + (i - (ls.length - 1) / 2) * 15, line, 14.5, "end");
  }
  for (const f of flows) if (f.cn) boxes.push({ key: `n:${f.key}`, x: f.cn.x, y: f.cn.y - 10, w: f.cn.w, h: 13 });
  for (const l of input.libs) text(`l:${l.id}`, TX, lyOf[l.id] + 5, l.name, 15);
  for (const f of input.families)
    text(`f:${f}`, XT - 8, famY[f].y + 5, `${f}  ${famY[f].n} libraries · ${famY[f].prs} PRs`, 14.5);
  return {
    H,
    hdrY,
    stY,
    lyOf,
    famY,
    libOrder,
    libBottom,
    spineEnd,
    flows,
    ports,
    paths,
    cap,
    ds,
    wingBottom,
    lanes,
    labels,
    dock,
    boxes,
    k,
    P,
    DS,
  };
}
export type Geometry = ReturnType<typeof layout>;

/** Points along an M/L/C path, for the dock's edge. */
export function sample(d: string): [number, number][] {
  const out: [number, number][] = [];
  let cx = 0;
  let cy = 0;
  for (const seg of d.match(/[MLC][^MLC]*/g) ?? []) {
    const n = seg.slice(1).trim().split(/[ ,]+/).map(Number);
    if (seg[0] === "C") {
      for (let t = 0.1; t <= 1.001; t += 0.1) {
        const u = 1 - t;
        out.push([
          u ** 3 * cx + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4],
          u ** 3 * cy + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5],
        ]);
      }
      [cx, cy] = [n[4], n[5]];
    } else {
      if (seg[0] === "L") for (let t = 0; t <= 1.001; t += 0.05) out.push([cx + (n[0] - cx) * t, cy + (n[1] - cy) * t]);
      [cx, cy] = [n[0], n[1]];
      if (seg[0] === "M") out.push([cx, cy]);
    }
  }
  return out;
}
