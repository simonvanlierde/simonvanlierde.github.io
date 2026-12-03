// The home figure's behaviour. The HTML is already drawn (src/components/SystemMap.astro); this
// toggles classes for hover, pin, route sets and search, keeps the selection in the URL hash, and
// runs the keyboard. The model is rebuilt from the same data the build used.
import { card, dockHtml, esc, restHtml, sheetHtml } from "../data/systemCards.ts";
import { connectorPath } from "../data/systemConnector.ts";
import { buildModel, type EdgeKind, type MapInput, RELATION_NAMES, type SetId } from "../data/systemModel.ts";

interface Data {
  input: MapInput;
  pin: string | null;
  full: Frame;
  compact: Frame;
}
interface Frame {
  /** The frame's x positions: spine, ports, library column and dataset rail. */
  k: { XS: number; PORTX: number; XT: number; XL: number };
  labels: Record<string, { kind: string; n: number; x: number; y: number }[]>;
  dockTop: number;
}
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];

const root = $("[data-sm]");
if (root) init();

function init() {
  const D: Data = JSON.parse($("#sm-data").textContent ?? "{}");
  const M = buildModel(D.input);
  const { P, L, DS, ST, E, nameOf } = M;
  const phoneMQ = matchMedia("(max-width:1119px)");
  const phone = () => phoneMQ.matches;
  // Both frames are in the HTML. The one the screen shows is bound; a resize across a breakpoint swaps the other in
  // and rebinds, so the page keeps its scroll, focus and selection.
  const compactMQ = matchMedia("(min-width:1120px) and (max-width:1389px)");
  const fullMQ = matchMedia("(min-width:1390px)");
  const figs = $$(".fig") as unknown as SVGSVGElement[];
  const figFor = () => figs.find((f) => f.id === (compactMQ.matches ? "svg-c" : "svg-f")) as SVGSVGElement;
  let svg = figFor();
  let frame = compactMQ.matches ? D.compact : D.full;
  if (compactMQ.matches || fullMQ.matches) for (const f of figs) if (f !== svg) f.remove();
  const live = $("#live");
  const state = {
    set: "relation" as SetId,
    pin: D.pin,
    hov: null as string | null,
    prev: null as string | null,
    q: "",
    from: null as string | null,
  };
  const act = () => state.hov ?? state.pin;
  const NS = "http://www.w3.org/2000/svg";

  // ---------- handles on the drawn elements ----------
  let nodeEl = new Map<string, HTMLElement>();
  let edgeEl = new Map<string, { b: Element; c: Element; g: Element }>();
  let trunkEl = new Map<string, { b: Element; c: Element; g: Element }>();
  let ordSpine: string[] = [];
  let ordLib: string[] = [];
  let ordDs: string[] = [];
  let rover = "";
  const flows = new Map<string, string[]>(); // trunk key -> its branch edge ids
  const rowY = (k: string) => Number(nodeEl.get(k)?.dataset.y);
  const gid = (id: string) => $(`#${id}${svg.dataset.sfx}`, svg);
  function bind() {
    nodeEl = new Map($$(".node", svg).map((g) => [g.dataset.k as string, g]));
    edgeEl = new Map();
    for (const b of $$("[data-e]", svg)) {
      const id = b.dataset.e as string;
      edgeEl.set(id, { b, c: $(`[data-ec="${CSS.escape(id)}"]`, svg), g: $(`[data-eg="${CSS.escape(id)}"]`, svg) });
    }
    trunkEl = new Map();
    for (const b of $$("[data-t]", svg)) {
      const k = b.dataset.t as string;
      trunkEl.set(k, { b, c: $(`[data-tc="${CSS.escape(k)}"]`, svg), g: $(`[data-tg="${CSS.escape(k)}"]`, svg) });
    }
    // top to bottom as drawn, so the arrow keys follow the spine, not the order the nodes were printed in
    ordSpine = [...nodeEl.keys()].filter((k) => k[0] === "s" || k[0] === "p").sort((a, b) => rowY(a) - rowY(b));
    ordLib = [...nodeEl.keys()].filter((k) => k[0] === "l");
    ordDs = [...nodeEl.keys()].filter((k) => k[0] === "d").sort((a, b) => rowY(a) - rowY(b));
    rover = state.pin && nodeEl.has(state.pin) ? state.pin : ordSpine[0];
    flows.clear();
    for (const e of E)
      if (e.kind === "checks")
        for (const k of trunkEl.keys())
          if (k.startsWith(`${e.src}|checks|`) && edgeEl.has(e.id)) flows.set(k, [...(flows.get(k) ?? []), e.id]);
  }
  bind();
  const relCol = (id: string) => M.edgeColor(M.EB.get(id) as never);

  // ---------- what is lit ----------
  let lastKey: string | null = null;
  function refresh() {
    const key = act();
    const { eS, nS, ec, nc } = M.litOf(key);
    svg.classList.toggle("act", !!key);
    $("#acc").classList.toggle("act", !!key);
    for (const [id, el] of edgeEl) {
      const on = eS.has(id);
      for (const e of [el.b, el.g, el.c]) if (on) (e as SVGElement).style.setProperty("--lc", ec.get(id) ?? relCol(id));
      el.b.classList.toggle("lit", on);
      gid(on ? "gLit" : "gGround").appendChild(el.b);
      el.g.classList.toggle("on", on && M.EB.get(id)?.kind !== "pub");
      el.c.classList.toggle("on", on);
    }
    for (const [k, el] of trunkEl) {
      const le = (flows.get(k) ?? []).find((id) => eS.has(id));
      for (const e of [el.b, el.g, el.c]) if (le) (e as SVGElement).style.setProperty("--lc", ec.get(le) ?? relCol(le));
      el.b.classList.toggle("lit", !!le);
      gid(le ? "gLit" : "gGround").appendChild(el.b);
      el.g.classList.toggle("on", !!le);
      el.c.classList.toggle("on", !!le);
    }
    for (const [k, g] of nodeEl) {
      const on = nS.has(k);
      g.classList.toggle("lit", on);
      g.classList.toggle("sel", state.pin === k);
      if (on) g.style.setProperty("--lc", nc.get(k) ?? "var(--sm-ink)");
      g.setAttribute("aria-pressed", String(state.pin === k));
      g.setAttribute("tabindex", k === rover ? "0" : "-1");
    }
    for (const el of $$("[data-s]", svg)) {
      const k = el.dataset.s as string;
      el.classList.toggle("lit", nS.has(k) && [...eS].some((id) => M.EB.get(id)?.src === k));
    }
    for (const g of $$("[data-lane]", svg)) {
      const on = !!key && key[0] === "r" && `r:${g.dataset.lane}` === key;
      for (const x of $$(".lane,.ldot", g)) x.classList.toggle("lit", on);
    }
    for (const b of $$(".chip[data-r]"))
      b.setAttribute("aria-pressed", String(state.pin === `r:${state.set}|${b.dataset.r}`));
    laneLabels();
    drawConn();
    renderDock();
    applyFilter();
    phoneRefresh(nS, nc);
    announce();
  }
  function mk(name: string, attrs: Record<string, string | number>, text?: string) {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    if (text) e.textContent = text;
    return e;
  }
  // the lit station's route names itself where it leaves the station
  function laneLabels() {
    const g = gid("gLab");
    g.replaceChildren();
    const k = act();
    if (k?.[0] !== "p") return;
    for (const q of frame.labels[k.slice(2)] ?? [])
      g.appendChild(
        mk("text", { class: "ll", x: q.x, y: q.y }, `${RELATION_NAMES[q.kind as EdgeKind].toLowerCase()} ${q.n}`),
      );
  }
  function drawConn() {
    const g = gid("gConn");
    g.replaceChildren();
    const k = state.pin;
    if (k?.[0] !== "p") return;
    const c = connectorPath(frame.k.XS, +(nodeEl.get(k)?.dataset.y ?? 0), frame.dockTop);
    if (!c) return;
    g.appendChild(mk("path", { d: c.d, class: "conn" }));
    g.appendChild(mk("circle", { cx: c.x, cy: c.top, r: 3, class: "cdot" }));
  }
  function announce() {
    const k = state.pin;
    if (k === lastKey) return;
    lastKey = k;
    live.textContent = k ? `${nameOf(k)} selected. ${card(M, k).cap}` : "Selection cleared.";
  }

  // ---------- the dock ----------
  let noMatch = false;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const allNames = () => [
    ...D.input.projects.map((p) => p.name),
    ...D.input.libs.map((l) => l.name),
    ...D.input.dsets.map((d) => d.name),
    ...D.input.stages.map((s) => s.label),
  ];
  function lev(a: string, b: string) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function suggest() {
    const q = norm(state.q);
    if (q.length < 3) return null;
    let best: string | null = null;
    let bd = 3;
    for (const n of allNames()) {
      const nn = norm(n);
      const dd = nn.startsWith(q) ? 0 : lev(q, nn);
      if (dd < bd) {
        bd = dd;
        best = n;
      }
    }
    return best;
  }
  const noMatchHtml = (sg: string | null, id: string) =>
    `<p>No stage, project, library or dataset matches “${esc(state.q.trim())}”.</p>${sg ? `<p>Did you mean <button type="button" class="sg">${esc(sg)}</button>?</p>` : ""}<p><button type="button" class="clr">Clear search</button> · <a href="/archive/">Open the Index</a></p><!--${id}-->`;
  function setCap(t: string) {
    $("#cap").textContent = t;
  }
  // The body is rewritten only when its card changes: a hover must not destroy the focus on a dock link.
  let dockSig = D.pin ?? ""; // the page was drawn with the default pin's card (or the rest line when there is none)
  function renderDock() {
    const dock = $("#dock");
    const body = $("#dockbody");
    const k = state.pin ?? state.prev;
    const sig = noMatch ? `none|${state.q}` : (k ?? "");
    const same = sig === dockSig;
    dockSig = sig;
    dock.classList.toggle("prev", !state.pin && !!state.prev);
    dock.classList.toggle("sel", !!k && !noMatch);
    dock.classList.toggle("pinned", !!state.pin && !noMatch);
    if (noMatch) {
      dock.classList.remove("rest");
      setCap("Highlighted: nothing matches the search.");
      if (same) return;
      const sg = suggest();
      body.innerHTML = `<div class="rest-l" role="status">${noMatchHtml(sg, "d")}</div>`;
      $(".clr", body).onclick = () => {
        setQ("");
        $<HTMLInputElement>("#q").focus();
      };
      const b = $<HTMLButtonElement>(".sg", body);
      if (b)
        b.onclick = () => {
          setQ(sg ?? "");
          $<HTMLInputElement>("#q").focus();
        };
      return;
    }
    dock.classList.toggle("rest", !k);
    if (!k) {
      setCap("");
      if (!same) body.innerHTML = restHtml(M);
      return;
    }
    const c = card(M, k);
    setCap(c.cap);
    if (!same) body.innerHTML = dockHtml(M, c);
  }

  // ---------- URL hash: selection, route set and colour mode ----------
  const keyHash = (k: string) =>
    k[0] === "p"
      ? `p=${k.slice(2)}`
      : k[0] === "l"
        ? `l=${encodeURIComponent(L.get(k.slice(2))?.name ?? "")}`
        : k[0] === "d"
          ? `d=${k.slice(2)}`
          : k[0] === "s"
            ? `s=${k.slice(2)}`
            : `r=${encodeURIComponent(k.slice(2))}`;
  function hashFor() {
    const q = [state.pin ? keyHash(state.pin) : "sel=none"];
    if (state.set !== "relation") q.push(`set=${state.set}`);
    if (document.documentElement.dataset.theme === "light") q.push("mode=paper");
    return `#${q.join("&")}`;
  }
  function parseHash() {
    const q = new URLSearchParams(location.hash.slice(1));
    const set = M.shown.includes(q.get("set") as SetId) ? (q.get("set") as SetId) : "relation";
    const mode = (q.get("mode") === "paper" ? "light" : q.get("mode") === "dark" ? "dark" : null) as
      | "light"
      | "dark"
      | null;
    let pin: string | null = null;
    const p = q.get("p");
    const l = q.get("l");
    const d = q.get("d");
    const s = q.get("s");
    const r = q.get("r");
    if (p && P.has(p)) pin = `p:${p}`;
    else if (l) {
      const x = D.input.libs.find((z) => z.name === l || z.id === l);
      if (x) pin = `l:${x.id}`;
    } else if (d && DS.has(d)) pin = `d:${d}`;
    else if (s && ST.has(s)) pin = `s:${s}`;
    else if (r) {
      const key = r.includes("|") ? r : `${set}|${r}`;
      if (M.routes.has(key)) pin = `r:${key}`;
    }
    return { empty: !location.hash.slice(1), pin, set, mode };
  }
  const syncHash = () => {
    if (location.hash !== hashFor()) history.replaceState(null, "", hashFor());
  };

  // ---------- state changes ----------
  let quiet = false; // focus returned after Escape or close must not preview its lines
  // True while the history entry is the default state a visitor arrived at: its first change adds an entry, so Back returns to it.
  let onDefault = false;
  function setPin(k: string | null, o: { fromPop?: boolean; refocus?: boolean } = {}) {
    const prev = state.pin;
    state.pin = k;
    state.hov = null;
    state.prev = null;
    if (k?.[0] === "r") {
      const r = M.routes.get(k.slice(2));
      if (r && r.set !== state.set) setSet(r.set, true);
    }
    // One entry for the whole selection: Back leaves it instead of stepping through every pin.
    if (!o.fromPop && k !== prev) {
      history[prev && !onDefault ? "replaceState" : "pushState"](null, "", hashFor());
      onDefault = false;
    }
    if (k && nodeEl.has(k)) rover = k;
    if (k) phoneOpenFor(k);
    refresh();
    if (k && !o.fromPop) reveal(k);
    if (o.refocus && prev) {
      const el = nodeEl.get(prev);
      if (el) {
        quiet = true;
        el.focus();
        quiet = false;
      }
    }
  }
  // The pinned card sticks to the viewport's bottom, so a pinned item and its route's start scroll up above it.
  function reveal(k: string) {
    if (phone() || !nodeEl.has(k)) return;
    const dock = $(".dockin").getBoundingClientRect();
    const smooth = matchMedia("(prefers-reduced-motion: no-preference)").matches ? "smooth" : "auto";
    if (compactMQ.matches) {
      // The card sits in the page flow under the spine: show it whole when the item stays in view, else the item wins.
      const n = (nodeEl.get(k) as HTMLElement).getBoundingClientRect();
      const view = innerHeight - 8;
      const hi = n.top - 8;
      const lo =
        Math.max(dock.bottom, n.bottom) - view <= hi ? Math.max(dock.bottom, n.bottom) - view : n.bottom - view;
      const d = Math.min(Math.max(0, lo), hi);
      if (Math.abs(d) > 1) scrollBy({ top: d, behavior: smooth });
      return;
    }
    // Only what stands over the card's columns can be covered by it.
    const floor = (r: DOMRect) =>
      r.right > dock.left && r.left < dock.right ? Math.min(dock.top, innerHeight) - 16 : innerHeight - 8;
    const span = (keys: Iterable<string>) => {
      const rs = [...keys].flatMap((n) => nodeEl.get(n)?.getBoundingClientRect() ?? []);
      return { lo: Math.max(...rs.map((r) => r.bottom - floor(r))), hi: Math.min(...rs.map((r) => r.top)) - 8 };
    };
    // Scroll by d: the bottom needs d >= lo, the top needs d <= hi. When the whole route does not fit, the pinned item wins.
    let { lo, hi } = span(M.litOf(k).nS);
    if (lo > hi) ({ lo, hi } = span([k]));
    const d = Math.min(Math.max(0, lo), hi);
    if (Math.abs(d) > 1) scrollBy({ top: d, behavior: smooth });
  }
  const togglePin = (k: string) => setPin(state.pin === k ? null : k);
  let prevTimer: ReturnType<typeof setTimeout> | undefined;
  function setHov(k: string | null) {
    if (k === state.hov) return;
    state.hov = k;
    state.prev = null;
    clearTimeout(prevTimer);
    if (k && !state.pin)
      prevTimer = setTimeout(() => {
        if (state.hov === k && !state.pin) {
          state.prev = k;
          renderDock();
        }
      }, 150);
    refresh();
  }
  function setSet(s: SetId, silent = false) {
    if (s === state.set) return;
    state.set = s;
    if (state.pin?.[0] === "r" && M.routes.get(state.pin.slice(2))?.set !== s) state.pin = null;
    for (const g of $$("[data-lane-set]", svg)) g.classList.toggle("off", g.dataset.laneSet !== s);
    for (const g of $$("[data-chips]")) g.classList.toggle("off", g.dataset.chips !== s);
    for (const b of $$("[data-set]")) {
      b.setAttribute("aria-pressed", String(b.dataset.set === s));
    }
    $("#kkey").hidden = s === "kind";
    if (!silent) {
      refresh();
      syncHash();
    }
  }
  // Both frames take the handlers once; they read the bound maps when they run.
  const onFig = <K extends keyof SVGElementEventMap>(type: K, fn: (ev: SVGElementEventMap[K]) => void) => {
    for (const f of figs) f.addEventListener(type, fn);
  };
  onFig("click", (ev) => {
    const n = (ev.target as Element).closest<HTMLElement>(".node");
    if (n) togglePin(n.dataset.k as string);
    else setPin(null);
  });
  onFig("pointerover", (ev) => {
    const n = (ev.target as Element).closest<HTMLElement>(".node");
    setHov(n ? (n.dataset.k as string) : null);
  });
  onFig("pointerleave", () => setHov(null));
  onFig("focusin", (ev) => {
    const n = (ev.target as Element).closest<HTMLElement>(".node");
    if (!n) return;
    rover = n.dataset.k as string;
    for (const g of nodeEl.values()) g.setAttribute("tabindex", g === n ? "0" : "-1");
    if (!quiet) setHov(rover);
  });
  onFig("focusout", () => setHov(null));

  // ---------- keyboard: one Tab stop, arrows along the spine ----------
  const hintEl = $("#hint");
  let hintT: ReturnType<typeof setTimeout> | undefined;
  function hint(msg: string, k: string) {
    hintEl.textContent = msg;
    hintEl.hidden = false;
    // Cleared first, so the same message said twice is announced twice.
    live.textContent = "";
    setTimeout(() => {
      live.textContent = msg;
    }, 40);
    const y = +(nodeEl.get(k)?.dataset.y ?? 0);
    const { XT, XL, PORTX } = frame.k;
    const x = k[0] === "l" ? XT - hintEl.offsetWidth - 18 : k[0] === "d" ? Math.max(8, XL - 232) : PORTX + 28;
    hintEl.style.left = `${x}px`;
    hintEl.style.top = `${y - 12}px`;
    clearTimeout(hintT);
    hintT = setTimeout(() => {
      hintEl.hidden = true;
    }, 2600);
  }
  const colOf = (k: string) => (k[0] === "l" ? ordLib : k[0] === "d" ? ordDs : ordSpine);
  onFig("keydown", (ev) => {
    const n = (ev.target as Element).closest<HTMLElement>(".node");
    if (!n) return;
    const k = n.dataset.k as string;
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (ev.key === "Enter" && state.pin === k && k[0] === "p") readStory(k.slice(2));
      else togglePin(k);
      return;
    }
    if (!ev.key.startsWith("Arrow") && ev.key !== "Home" && ev.key !== "End") return;
    ev.preventDefault();
    const col = colOf(k);
    const i = col.indexOf(k);
    let next: string | null | undefined = null;
    let msg = "";
    if (ev.key === "Home") {
      next = col[0] === k ? null : col[0];
      msg = "First in this column";
    } else if (ev.key === "End") {
      next = col.at(-1) === k ? null : col.at(-1);
      msg = "Last in this column";
    } else if (ev.key === "ArrowDown") {
      next = col[i + 1];
      msg = "Last in this column";
    } else if (ev.key === "ArrowUp") {
      next = col[i - 1];
      msg = "First in this column";
    } else if (ev.key === "ArrowRight") {
      if (k[0] === "p" || k[0] === "s") {
        const t = E.filter((e) => e.src === k && e.dst[0] === "l")
          .map((e) => e.dst)
          .sort((a, b) => ordLib.indexOf(a) - ordLib.indexOf(b));
        if (t[0]) {
          next = t[0];
          state.from = k;
        } else msg = `No libraries from ${nameOf(k)}`;
      } else if (k[0] === "d") next = `p:${DS.get(k.slice(2))?.proj}`;
      else msg = "Libraries are the last column";
    } else if (ev.key === "ArrowLeft") {
      if (k[0] === "l") {
        const srcs = E.filter((e) => e.dst === k).map((e) => e.src);
        next =
          state.from && srcs.includes(state.from)
            ? state.from
            : srcs.sort((a, b) => ordSpine.indexOf(a) - ordSpine.indexOf(b))[0];
        if (!next) msg = "No project reaches this library";
      } else if (k[0] === "p") {
        next = E.filter((e) => e.src === k && e.ds).map((e) => e.dst)[0];
        if (!next) msg = `No datasets for ${nameOf(k)}`;
      } else msg = k[0] === "d" ? "Datasets are the first column" : "Stages have nothing further left";
    }
    const target = next && nodeEl.get(next);
    if (target && next) {
      rover = next;
      refresh();
      target.focus();
      // Firefox does not scroll a focused SVG <g> into view; the node's scroll-margin keeps it clear of the card.
      const r = target.getBoundingClientRect();
      const below = r.bottom + parseFloat(getComputedStyle(target).scrollMarginBottom) - innerHeight;
      const d = r.top < 0 ? r.top - 8 : Math.max(0, below);
      if (d) scrollBy({ top: d });
    } else if (!next) hint(msg, k);
  });
  const inInput = (t: EventTarget | null) => !!(t as Element)?.matches?.("input,textarea");
  const isSearch = (t: EventTarget | null) => (t as Element)?.id === "q" || (t as Element)?.id === "pq";
  document.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || (inInput(ev.target) && !isSearch(ev.target))) return;
    if (ev.key === "/" && !inInput(ev.target) && !phone()) {
      ev.preventDefault();
      $<HTMLInputElement>("#q").focus();
    } else if (ev.key === "Escape") {
      if (!$("#help").hidden) toggleHelp(false);
      else if (inInput(ev.target) && (ev.target as HTMLInputElement).value) setQ("");
      else if (state.pin || state.hov) setPin(null, { refocus: true });
    } else if (ev.key === "?" && !inInput(ev.target)) toggleHelp(Boolean($("#help").hidden));
  });
  const helpEl = $("#help");
  const helpBtn = $("#helpbtn");
  function toggleHelp(on: boolean) {
    helpEl.hidden = !on;
    helpBtn.setAttribute("aria-expanded", String(on));
  }
  helpBtn.addEventListener("click", () => toggleHelp(Boolean(helpEl.hidden)));

  // ---------- search ----------
  const matches = (k: string) => {
    const q = norm(state.q);
    return !q || norm(nameOf(k) ?? "").includes(q);
  };
  function applyFilter() {
    hintEl.hidden = true;
    const q = norm(state.q);
    let n = 0;
    for (const [k, g] of nodeEl) {
      const m = matches(k);
      g.classList.toggle("nomatch", !!q && !m);
      if (m) n++;
    }
    for (const b of $$("#acc [data-k]")) b.classList.toggle("nomatch", !!q && !matches(b.dataset.k as string));
    const none = !!q && n === 0;
    svg.classList.toggle("none", none);
    $("#acc").classList.toggle("none", none);
    if (none || none !== noMatch) {
      noMatch = none;
      renderDock();
    }
    const e = $("#pempty");
    e.hidden = !none;
    const s2 = none ? suggest() : null;
    e.innerHTML = none ? noMatchHtml(s2, "p") : "";
    const b = $<HTMLButtonElement>(".clr", e);
    if (b)
      b.onclick = () => {
        setQ("");
        $<HTMLInputElement>("#pq").focus();
      };
    const sb = $<HTMLButtonElement>(".sg", e);
    if (sb)
      sb.onclick = () => {
        setQ(s2 ?? "");
        $<HTMLInputElement>("#pq").focus();
      };
  }
  function setQ(v: string) {
    state.q = v;
    $<HTMLInputElement>("#q").value = v;
    $<HTMLInputElement>("#pq").value = v;
    applyFilter();
  }
  const firstMatch = () => [...ordSpine, ...ordLib, ...ordDs].find(matches);
  $("#q").addEventListener("input", (ev) => setQ((ev.target as HTMLInputElement).value));
  $("#pq").addEventListener("input", (ev) => setQ((ev.target as HTMLInputElement).value));
  $("#q").addEventListener("keydown", (ev) => {
    const m = (ev as KeyboardEvent).key === "Enter" && norm(state.q) ? firstMatch() : null;
    if (m) setPin(m);
  });
  $("#pq").addEventListener("keydown", (ev) => {
    const m = (ev as KeyboardEvent).key === "Enter" && norm(state.q) ? firstMatch() : null;
    if (m) {
      setPin(m);
      $("#menu").hidden = true;
      $("#pmenuBtn").setAttribute("aria-expanded", "false");
    }
  });

  // ---------- colour mode ----------
  function setTheme(t: "dark" | "light", save: boolean) {
    document.documentElement.dataset.theme = t;
    for (const b of $$("[data-theme-set]")) b.setAttribute("aria-pressed", String(b.dataset.themeSet === t));
    const pt = $("#ptheme");
    pt.textContent = t === "dark" ? "Paper" : "Dark";
    pt.setAttribute(
      "aria-label",
      `Colour mode: ${t === "dark" ? "dark" : "paper"}. Switch to ${t === "dark" ? "paper" : "dark"}`,
    );
    document.querySelector(".theme-toggle")?.setAttribute("aria-pressed", String(t === "dark"));
    if (save) {
      try {
        localStorage.setItem("theme", t);
      } catch {
        // storage blocked: the page works without it
      }
      syncHash();
    }
  }
  for (const b of $$("[data-theme-set]"))
    b.addEventListener("click", () => setTheme(b.dataset.themeSet as "dark" | "light", true));
  $("#ptheme").addEventListener("click", () =>
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true),
  );

  // ---------- route controls ----------
  document.addEventListener("click", (ev) => {
    const t = ev.target as Element;
    const s = t.closest<HTMLElement>("[data-set]");
    if (s) return setSet(s.dataset.set as SetId);
    const c = t.closest<HTMLElement>(".chip[data-r]");
    if (c) {
      const k = `r:${state.set}|${c.dataset.r}`;
      setPin(state.pin === k ? null : k);
    }
  });
  document.addEventListener("pointerover", (ev) => {
    const c = (ev.target as Element).closest?.<HTMLElement>(".chip[data-r]");
    if (c && !phone()) setHov(`r:${state.set}|${c.dataset.r}`);
  });
  document.addEventListener("pointerout", (ev) => {
    if ((ev.target as Element).closest?.(".chip[data-r]") && !phone()) setHov(null);
  });
  // ---------- phone: stages as an accordion, the station's libraries in two outlined groups ----------
  const openG = new Set($$(".gh[aria-expanded=true]").map((b) => (b.dataset.k as string).slice(2)));
  let via: string | null = state.pin?.[0] === "p" ? state.pin : null;
  function phoneOpenFor(k: string) {
    const { stageOf } = M;
    if (k[0] === "p") {
      via = k;
      openG.add(stageOf(k) as string);
    } else if (k[0] === "s") {
      via = null;
      openG.add(k.slice(2));
    } else if (k[0] === "l") {
      if (!via || !E.some((e) => e.src === via && e.dst === k)) {
        const e = E.find((x) => x.dst === k && x.src[0] === "p") ?? E.find((x) => x.dst === k);
        if (e) {
          via = e.src;
          openG.add(stageOf(e.src) as string);
        }
      } else openG.add(stageOf(via) as string);
    } else if (k[0] === "d") openG.add(stageOf(k) as string);
    else if (k[0] === "r") {
      const r = M.routes.get(k.slice(2));
      for (const p of r?.projs ?? []) openG.add(P.get(p)?.stage as string);
      for (const s of r?.stages ?? []) openG.add(s);
    }
  }
  function phoneRefresh(nS: Set<string>, nc: Map<string, string>) {
    for (const sec of $$("#acc .grp")) {
      const id = sec.dataset.g as string;
      const open = openG.has(id);
      $(".gh", sec).setAttribute("aria-expanded", String(open));
      ($(".gbody", sec) as HTMLElement).hidden = !open;
      sec.classList.toggle("lit", state.pin?.[0] === "r" && nS.has(`s:${id}`));
    }
    for (const g of $$("#acc .loop.direct")) {
      const id = (g.closest(".grp") as HTMLElement).dataset.g;
      g.classList.toggle("lit", state.pin === `s:${id}` || $$(".lb", g).some((b) => b.dataset.k === state.pin));
    }
    for (const stn of $$("#acc .stn")) {
      const here = !!state.pin && via === stn.dataset.stn;
      stn.classList.toggle("here", here);
      for (const l of $$(".loop", stn)) l.hidden = !here;
    }
    for (const b of $$("#acc [data-k]")) {
      const k = b.dataset.k as string;
      const on = nS.has(k);
      b.classList.toggle("lit", on);
      b.classList.toggle("sel", state.pin === k);
      if (on) b.style.setProperty("--lc", nc.get(k) ?? "var(--sm-ink)");
      b.setAttribute("aria-pressed", String(state.pin === k));
    }
    renderSheet();
  }
  const sheet = $("#sheet");
  let sheetOpen = false;
  function renderSheet() {
    const k = state.pin;
    if (!phone() || !k) {
      sheet.hidden = true;
      sheetOpen = false;
      sheet.classList.remove("open");
      document.documentElement.style.removeProperty("--sm-sheet-h");
      return;
    }
    const sheetMin = Number.parseFloat(getComputedStyle(root).getPropertyValue("--sm-sheet-min"));
    const c = card(M, k);
    sheet.hidden = false;
    $("h2", sheet).innerHTML = `${esc(c.title)}<small>${esc(c.sub)}</small>`;
    $("#sheetbody").innerHTML = sheetHtml(M, c);
    sheet.classList.toggle("open", sheetOpen);
    const more = $(".more", sheet);
    more.setAttribute("aria-expanded", String(sheetOpen));
    more.setAttribute("aria-label", sheetOpen ? "Show less" : "Show more");
    $("svg", more).style.transform = `rotate(${sheetOpen ? 180 : 0}deg)`;
    document.documentElement.style.setProperty("--sm-sheet-h", `${sheetOpen ? sheetMin : sheet.offsetHeight}px`);
    const el = $(`#acc [data-k="${CSS.escape(k)}"]`);
    if (!sheetOpen && el && el.getBoundingClientRect().bottom > innerHeight - sheetMin)
      el.scrollIntoView({ block: "nearest" });
  }
  $(".cls", sheet).addEventListener("click", () => setPin(null));
  $("#dock .x").addEventListener("click", () => setPin(null, { refocus: true }));
  $(".more", sheet).addEventListener("click", () => {
    sheetOpen = !sheetOpen;
    renderSheet();
  });
  for (const sec of $$("#acc .grp")) {
    $(".gh", sec).addEventListener("click", (ev) => {
      ev.stopPropagation();
      const id = sec.dataset.g as string;
      if (openG.has(id)) openG.delete(id);
      else openG.add(id);
      const { nS, nc } = M.litOf(act());
      phoneRefresh(nS, nc);
    });
  }
  $("#acc").addEventListener("click", (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>(".pb,.lb,.db");
    if (b) togglePin(b.dataset.k as string);
  });
  $("#pmenuBtn").addEventListener("click", () => {
    const m = $("#menu");
    m.hidden = !m.hidden;
    $("#pmenuBtn").setAttribute("aria-expanded", String(!m.hidden));
  });
  phoneMQ.addEventListener("change", () => refresh());

  // ---------- Read the story: tell the next page which station to grow out of ----------
  function readStory(id: string) {
    try {
      sessionStorage.setItem("sm-from", id);
    } catch {
      // storage blocked: the page works without it
    }
    location.assign(`/projects/${id}/`);
  }
  document.addEventListener("click", (ev) => {
    const a = (ev.target as Element).closest<HTMLAnchorElement>("a.go");
    if (!a) return;
    try {
      sessionStorage.setItem("sm-from", state.pin?.slice(2) ?? "");
    } catch {
      // storage blocked: the page works without it
    }
  });

  addEventListener("popstate", () => {
    const h = parseHash();
    if (h.mode) setTheme(h.mode, false);
    if (h.set !== state.set) setSet(h.set, true);
    state.pin = h.empty ? D.pin : h.pin;
    onDefault = !!D.pin && state.pin === D.pin;
    state.hov = null;
    state.prev = null;
    sheetOpen = false;
    if (state.pin) phoneOpenFor(state.pin);
    if (state.pin && nodeEl.has(state.pin)) rover = state.pin;
    refresh();
  });

  // ---------- boot ----------
  {
    const h = parseHash();
    let t: "dark" | "light" = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    if (h.mode) t = h.mode;
    setTheme(t, false);
    if (h.set !== "relation") setSet(h.set, true);
    state.pin = h.empty ? D.pin : h.pin;
    onDefault = h.empty && !!D.pin;
    if (state.pin) phoneOpenFor(state.pin);
    if (state.pin && nodeEl.has(state.pin)) rover = state.pin;
  }
  refresh();
  function swapFrame() {
    if (!compactMQ.matches && !fullMQ.matches) return;
    const next = figFor();
    if (next === svg) return;
    const hadFocus = svg.contains(document.activeElement);
    if (next.isConnected) {
      for (const f of figs) if (f !== next) f.remove();
    } else svg.replaceWith(next);
    svg = next;
    frame = compactMQ.matches ? D.compact : D.full;
    bind();
    for (const g of $$("[data-lane-set]", svg)) g.classList.toggle("off", g.dataset.laneSet !== state.set);
    refresh();
    if (hadFocus) {
      quiet = true;
      nodeEl.get(rover)?.focus();
      quiet = false;
    }
  }
  for (const mq of [compactMQ, fullMQ]) mq.addEventListener("change", swapFrame);
  // Old #project-<id> and #relab links are redirected to the project page by the layout's script.
  if (!/^#(project-|relab$)/.test(location.hash)) history.replaceState(null, "", hashFor());
  lastKey = state.pin;
  if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    root.classList.add("intro");
    setTimeout(() => root.classList.remove("intro"), 700);
  }
}
