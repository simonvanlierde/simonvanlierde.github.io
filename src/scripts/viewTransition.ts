// Home figure <-> project page: a cross-document view transition. The browser does the work once the
// CSS opts in (src/styles/transition.css); this names the elements for the duration of one transition
// and clears the names afterwards, so a page restored from the back/forward cache carries none.
// `navigation.activation` is missing in Safari before 26.2, so the clicked project also travels in
// sessionStorage ("sm-from", set by the figure when "Read the story" is used).

interface Swap {
  viewTransition?: { finished: Promise<unknown> } | null;
  activation?: { entry: { url: string }; from?: { url: string } | null };
}

const projectId = (url?: string | null) =>
  url ? (/^\/projects\/([\w-]+)\/$/.exec(new URL(url, location.href).pathname)?.[1] ?? null) : null;

const remembered = () => {
  try {
    return sessionStorage.getItem("sm-from");
  } catch {
    return null;
  }
};

const shown = (el: Element | null): el is HTMLElement => !!el && el.getBoundingClientRect().width > 0;

/** An HTML copy of a station's box, so the transition never has to snapshot a node inside the SVG. */
function standIn(id: string): HTMLElement | null {
  const src = document.querySelector(`#svg [data-k="p:${id}"] .ring, .pb[data-k="p:${id}"]`);
  if (!src || src.getBoundingClientRect().width === 0) return null;
  const r = src.getBoundingClientRect();
  const dock = document.querySelector(".sm .dock");
  const css = getComputedStyle(dock ?? document.body);
  const el = document.createElement("div");
  el.className = "sm-standin";
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, {
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    background: css.backgroundColor,
    color: css.color,
  });
  el.textContent = document.querySelector(`[data-k="p:${id}"] .pn, .pb[data-k="p:${id}"] .nm`)?.textContent ?? "";
  document.body.append(el);
  return el;
}

function claim(el: HTMLElement, n: string, done: Promise<unknown>, remove = false) {
  el.style.viewTransitionName = n;
  document.documentElement.style.setProperty("--vt-node", getComputedStyle(el).backgroundColor);
  done.finally(() => {
    el.style.viewTransitionName = "";
    document.documentElement.style.removeProperty("--vt-node");
    if (remove) el.remove();
  });
}

const figure = () => {
  const el = document.querySelector<HTMLElement>("#svg, .locator");
  return shown(el) ? el : null;
};

addEventListener("pageswap", (e) => {
  const vt = (e as unknown as Swap).viewTransition;
  if (!vt) return;
  const to = projectId((e as unknown as Swap).activation?.entry.url);
  const here = projectId(location.href);
  const fig = figure();
  if (fig) claim(fig, "fig", vt.finished);
  if (to && !here) {
    const s = standIn(to);
    if (s) claim(s, "node", vt.finished, true);
  } else if (here && !to && remembered() === here) {
    const head = document.querySelector<HTMLElement>(".project-head");
    if (head) claim(head, "node", vt.finished);
  }
});

addEventListener("pagereveal", (e) => {
  const vt = (e as unknown as Swap).viewTransition;
  if (!vt) return;
  const fig = figure();
  if (fig) claim(fig, "fig", vt.finished);
  const here = projectId(location.href);
  const from = projectId((navigation as unknown as { activation?: Swap["activation"] }).activation?.from?.url);
  if (here && remembered() === here) {
    const head = document.querySelector<HTMLElement>(".project-head");
    if (head) claim(head, "node", vt.finished);
  } else if (!here && from && remembered() === from) {
    const s = standIn(from);
    if (s) claim(s, "node", vt.finished, true);
  }
});
