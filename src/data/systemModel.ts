// The home figure's data model: stations along the research cycle, the libraries they check and
// improve, the datasets they read and publish, and the route sets that group them. Pure functions
// of a MapInput, shared by the build (layout, static HTML) and the browser (what a selection lights).
// systemMap.ts fills a MapInput from the site's data; the layout test fills one with a stress set.

export interface MapStage {
  id: string;
  label: string;
  n: number;
}
export interface MapProject {
  id: string;
  name: string;
  stage: string;
  kind: string;
  line: string;
  url: string;
  demo?: string;
  /** Latest release tag, its date and the release count, from upstream.json. */
  version?: string;
  released?: string;
  releases?: number;
  firstRelease?: string;
  language?: string;
}
export interface MapPr {
  n: number;
  t: string;
  d: string;
  u: string;
  /** The project of mine this merged PR came out of, when it has one. */
  via?: string;
}
export interface MapLib {
  id: string;
  name: string;
  family: string;
  stage: string;
  url: string;
  prs: MapPr[];
}
export interface MapDataset {
  id: string;
  name: string;
  role: "pub" | "read";
  proj: string;
  stage: string;
  url?: string;
}
export interface MapKind {
  id: string;
  label: string;
  short: string;
}
export interface MapInput {
  asOf: string;
  stages: MapStage[];
  kinds: MapKind[];
  projects: MapProject[];
  libs: MapLib[];
  families: string[];
  dsets: MapDataset[];
  checks: { from: string; to: string }[];
  reads: { from: string; to: string }[];
  themes?: { id: string; label: string; projs: string[] }[];
  personal: number;
  /** Merged PRs in libraries left off the stages, which the figure counts but does not draw. */
  outside: { prs: number; libs: number };
}

export type EdgeKind = "checks" | "improves" | "uses" | "pub";
/** `p:` project, `l:` library, `d:` dataset, `s:` stage head. A route is `r:<set>|<id>`. */
export interface Edge {
  id: string;
  kind: EdgeKind;
  src: string;
  dst: string;
  /** Merged PRs it stands for; one drawn line each. */
  n: number;
  /** A stage's PRs to a library no project of mine is tied to. */
  direct?: true;
  /** From a project to a dataset. */
  ds?: true;
  /** From a project to a project it reads. */
  pp?: true;
}
export type SetId = "relation" | "kind" | "family" | "theme" | "year" | "stack";
export interface Route {
  set: SetId;
  id: string;
  label: string;
  edges: string[];
  projs: string[];
  stages: string[];
  reach: string[];
  offered: boolean;
  /** CSS colour of the route's lit lines. */
  color: string;
}

export const SET_NAMES: Record<SetId, string> = {
  relation: "Relation",
  kind: "Work type",
  family: "Family",
  theme: "Theme",
  year: "Year",
  stack: "Built with",
};
/** The relation words as /vocab names them: `uses` is Reads, `checks` is Tested against (Checked against and Benchmarks both), `improves` is Contributed to. */
export const RELATION_NAMES: Record<EdgeKind, string> = {
  uses: "Reads",
  checks: "Tested against",
  improves: "Contributed to",
  pub: "Publishes",
};
const SET_ORDER = Object.keys(SET_NAMES) as SetId[];
const RELATIONS: EdgeKind[] = ["uses", "checks", "improves"];
/** A route needs this many stations and one library or dataset reached; a set needs this many routes. */
export const MIN_STATIONS = 2;
export const MIN_ROUTES = 3;

/** "2026-12-02" as "2 December 2026". */
export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function buildModel(input: MapInput) {
  const idx = <T extends { id: string }>(a: T[]) => new Map(a.map((x) => [x.id, x]));
  const P = idx(input.projects);
  const L = idx(input.libs);
  const DS = idx(input.dsets);
  const ST = idx(input.stages);
  const projectsOf = (stage: string) => input.projects.filter((p) => p.stage === stage);

  const E: Edge[] = [];
  for (const c of input.checks)
    E.push({ id: `c|${c.from}|${c.to}`, kind: "checks", src: `p:${c.from}`, dst: `l:${c.to}`, n: 1 });
  const tied = new Map<string, number>();
  for (const l of input.libs)
    for (const pr of l.prs) if (pr.via) tied.set(`${pr.via}|${l.id}`, (tied.get(`${pr.via}|${l.id}`) ?? 0) + 1);
  for (const [k, n] of tied) {
    const [from, to] = k.split("|");
    E.push({ id: `i|${from}|${to}`, kind: "improves", src: `p:${from}`, dst: `l:${to}`, n });
  }
  for (const l of input.libs) {
    const n = l.prs.filter((pr) => !pr.via).length;
    if (n)
      E.push({ id: `u|${l.stage}|${l.id}`, kind: "improves", direct: true, src: `s:${l.stage}`, dst: `l:${l.id}`, n });
  }
  for (const d of input.dsets)
    E.push({
      id: `w|${d.id}`,
      kind: d.role === "pub" ? "pub" : "uses",
      src: `p:${d.proj}`,
      dst: `d:${d.id}`,
      n: 1,
      ds: true,
    });
  for (const r of input.reads)
    E.push({ id: `r|${r.from}|${r.to}`, kind: "uses", src: `p:${r.from}`, dst: `p:${r.to}`, n: 1, pp: true });
  const EB = new Map(E.map((e) => [e.id, e]));

  const kindLabel = (id: string) => input.kinds.find((k) => k.id === id)?.label ?? id;
  const sets = new Map<SetId, Route[]>();
  const defs: Record<SetId, { id: string; label: string; projs?: string[] }[]> = {
    relation: RELATIONS.map((id) => ({ id, label: RELATION_NAMES[id] })),
    kind: input.kinds.map((k) => ({
      id: k.id,
      label: k.short,
      projs: input.projects.filter((p) => p.kind === k.id).map((p) => p.id),
    })),
    family: input.families.map((id) => ({ id, label: id })),
    theme: (input.themes ?? []).map((t) => ({ id: t.id, label: t.label, projs: t.projs })),
    year: groups((p) => p.firstRelease?.slice(0, 4)).sort((a, b) => a.id.localeCompare(b.id)),
    stack: groups((p) => p.language),
  };
  function groups(of: (p: MapProject) => string | undefined) {
    const by = new Map<string, string[]>();
    for (const p of input.projects) {
      const k = of(p);
      if (k) by.set(k, [...(by.get(k) ?? []), p.id]);
    }
    return [...by].map(([id, projs]) => ({ id, label: id, projs }));
  }
  const edgeIn = (set: SetId, r: { id: string; projs?: string[] }, e: Edge) => {
    if (set === "relation") return e.kind === r.id;
    if (set === "family") return e.dst[0] === "l" && L.get(e.dst.slice(2))?.family === r.id;
    return e.src[0] === "p" && (r.projs ?? []).includes(e.src.slice(2));
  };
  const color = (set: SetId, id: string, i: number) =>
    set === "relation"
      ? `var(--sm-${id === "improves" ? "imp" : id})`
      : set === "kind"
        ? `var(--sm-k-${id.split("-")[0]})`
        : set === "theme"
          ? `var(--sm-t-${i % 3})`
          : `var(--sm-f-${i % 6})`;
  for (const set of SET_ORDER) {
    sets.set(
      set,
      defs[set].map((r, i) => {
        const es = E.filter((e) => edgeIn(set, r, e));
        const projs =
          set === "kind" || set === "theme" || set === "year" || set === "stack"
            ? (r.projs ?? [])
            : [
                ...new Set(
                  es
                    .flatMap((e) => [e.src, e.pp ? e.dst : ""])
                    .filter((k) => k[0] === "p")
                    .map((k) => k.slice(2)),
                ),
              ];
        const reach = [...new Set(es.map((e) => e.dst).filter((k) => k[0] === "l" || k[0] === "d"))];
        return {
          set,
          id: r.id,
          label: set === "kind" ? kindLabel(r.id) : r.label,
          edges: es.map((e) => e.id),
          projs,
          stages: [...new Set(es.filter((e) => e.src[0] === "s").map((e) => e.src.slice(2)))],
          reach,
          offered: projs.length >= MIN_STATIONS && reach.length >= 1,
          color: color(set, r.id, i),
        };
      }),
    );
  }
  const shown = SET_ORDER.filter((s) => (sets.get(s) ?? []).filter((r) => r.offered).length >= MIN_ROUTES);
  const offered = (s: SetId) => (sets.get(s) ?? []).filter((r) => r.offered);
  const routes = new Map<string, Route>(
    shown.flatMap((s) => offered(s).map((r) => [`${s}|${r.id}`, r] as [string, Route])),
  );

  const prsTotal = input.libs.reduce((s, l) => s + l.prs.length, 0);
  const untied = input.libs.reduce((s, l) => s + l.prs.filter((p) => !p.via).length, 0);
  const totals = { prs: prsTotal, untied, tied: prsTotal - untied, outside: input.outside };
  const countLine =
    `Counted ${longDate(input.asOf)}: ${plural(prsTotal, "merged PR")}` +
    (untied && totals.tied
      ? `, ${untied} on my own and ${totals.tied} through a project.`
      : untied
        ? ", all on my own."
        : ", all through a project.") +
    (input.outside.prs
      ? ` ${input.outside.prs} more, in ${plural(input.outside.libs, "library", "libraries")} outside the stages, are not drawn.`
      : "");

  const busiest = [...input.projects].sort(
    (a, b) => E.filter((e) => e.src === `p:${b.id}`).length - E.filter((e) => e.src === `p:${a.id}`).length,
  )[0];
  /** The station pinned on load; null when the figure has no project. */
  const defaultPin: string | null = P.has("brightway-benchmarks")
    ? "p:brightway-benchmarks"
    : busiest
      ? `p:${busiest.id}`
      : null;

  /** A stage's own PRs to libraries no project of mine is tied to: the total, by family, and the sentence that says so. */
  const directOf = (stage: string) => {
    const by = new Map<string, number>();
    for (const e of E)
      if (e.src === `s:${stage}`) {
        const f = L.get(e.dst.slice(2))?.family ?? "";
        by.set(f, (by.get(f) ?? 0) + e.n);
      }
    const n = [...by.values()].reduce((a, b) => a + b, 0);
    const split = by.size > 1 ? ` (${[...by].map(([f, c]) => `${c} ${f}`).join(", ")})` : "";
    return { n, by, text: `${plural(n, "merged PR")} on my own${split}` };
  };

  /** The stage a station, stage or dataset key belongs to. */
  const stageOf = (k: string) =>
    k[0] === "p"
      ? P.get(k.slice(2))?.stage
      : k[0] === "s"
        ? k.slice(2)
        : k[0] === "d"
          ? DS.get(k.slice(2))?.stage
          : undefined;

  const nameOf = (k: string) =>
    k[0] === "p"
      ? P.get(k.slice(2))?.name
      : k[0] === "l"
        ? L.get(k.slice(2))?.name
        : k[0] === "d"
          ? DS.get(k.slice(2))?.name
          : k[0] === "s"
            ? ST.get(k.slice(2))?.label
            : routes.get(k.slice(2))?.label;

  const edgeColor = (e: Edge) =>
    e.kind === "improves"
      ? "var(--sm-imp)"
      : e.kind === "checks"
        ? "var(--sm-checks)"
        : e.kind === "uses"
          ? "var(--sm-uses)"
          : "var(--sm-pub)";

  /** The edges and nodes a selection lights, each with the colour it takes: the route's own, or its relation's. */
  function litOf(key: string | null) {
    const eS = new Set<string>();
    const nS = new Set<string>();
    let col: string | null = null;
    if (key) {
      nS.add(key);
      const add = (es: Edge[]) => {
        for (const e of es) {
          eS.add(e.id);
          nS.add(e.src);
          nS.add(e.dst);
        }
      };
      const t = key[0];
      if (t === "p") {
        add(E.filter((e) => e.src === key || (e.pp && e.dst === key)));
        const st = P.get(key.slice(2))?.stage;
        if (st) nS.add(`s:${st}`);
      } else if (t === "l" || t === "d") add(E.filter((e) => e.dst === key));
      else if (t === "s") {
        const ps = projectsOf(key.slice(2));
        const pk = new Set(ps.map((p) => `p:${p.id}`));
        add(E.filter((e) => e.src === key || (pk.has(e.src) && e.dst[0] === "l")));
        for (const p of ps) nS.add(`p:${p.id}`);
      } else {
        const r = routes.get(key.slice(2));
        if (r) {
          add(r.edges.map((i) => EB.get(i) as Edge));
          for (const p of r.projs) nS.add(`p:${p}`);
          for (const s of r.stages) nS.add(`s:${s}`);
          col = r.color;
        }
      }
    }
    const ec = new Map([...eS].map((id) => [id, col ?? edgeColor(EB.get(id) as Edge)]));
    const nc = new Map<string, string>();
    for (const n of nS) {
      const e = E.find((x) => eS.has(x.id) && (x.src === n || x.dst === n));
      nc.set(n, col ?? (e ? edgeColor(e) : "var(--sm-ink)"));
    }
    return { eS, nS, col, ec, nc };
  }

  return {
    input,
    P,
    L,
    DS,
    ST,
    E,
    EB,
    sets,
    shown,
    offered,
    routes,
    totals,
    countLine,
    defaultPin,
    nameOf,
    stageOf,
    directOf,
    litOf,
    edgeColor,
    projectsOf,
    kindLabel,
  };
}
export type Model = ReturnType<typeof buildModel>;
