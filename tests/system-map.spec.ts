import { expect, type Page, test } from "@playwright/test";

const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
const node = (page: Page, key: string) => page.locator(`svg.fig [data-k="${key}"]`);
const dockTitle = (page: Page) => page.locator("#dockbody h2");

/** Pins every station, dataset and library in turn and lists what its card does not hold: content past the card's
 * edge, a list that scrolls, or a button that crosses the left column's edge. */
async function cardOverflows(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const n of document.querySelectorAll<HTMLElement>("svg.fig .node")) {
      if (n.getAttribute("aria-pressed") === "true") continue;
      n.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      const dock = (document.querySelector("#dock") as HTMLElement).getBoundingClientRect();
      for (const e of document.querySelectorAll<HTMLElement>("#dock *")) {
        const b = e.getBoundingClientRect();
        if (b.width && (b.bottom > dock.bottom - 2 || b.right > dock.right - 2))
          out.push(`${n.dataset.k}: ${e.className || e.tagName} leaves the card`);
      }
      const col = document.querySelector("#dock .dk-a")?.getBoundingClientRect();
      for (const a of document.querySelectorAll<HTMLElement>("#dock .links a"))
        if (col && a.getBoundingClientRect().right > col.right + 0.5)
          out.push(`${n.dataset.k}: ${a.textContent} crosses its column`);
      const l = document.querySelector<HTMLElement>("#dock .dk-l");
      if (l && l.scrollHeight > l.clientHeight + 1) out.push(`${n.dataset.k}: the list scrolls`);
    }
    return out;
  });
}

/** Pins one item from the rest state, as a visitor would, and says whether its box is in the viewport and clear of the card. */
async function pinnedClear(page: Page, key: string) {
  // Firefox does not scroll to an SVG <g>, so the click goes to the node's hit rect, which scrolls in every engine.
  await page.locator(`svg.fig [data-k="${key}"] .hit`).click();
  await expect(page.locator("#dock.rest")).toHaveCount(0);
  const clear = () =>
    page.evaluate((k) => {
      const box = document.querySelector(`svg.fig [data-k="${k}"]`)?.getBoundingClientRect() as DOMRect;
      const dock = (document.querySelector(".dockin") as HTMLElement).getBoundingClientRect();
      const apart =
        box.right <= dock.left || box.left >= dock.right || box.bottom <= dock.top || box.top >= dock.bottom;
      return apart && box.top >= 0 && box.bottom <= innerHeight;
    }, key);
  await expect.poll(clear, { message: `${key} is in view and clear of the card` }).toBe(true);
}

test.describe("desktop", () => {
  test.use({ viewport: desktop });

  test("loads with brightway-benchmarks pinned, Escape clears it, a library shows its PR titles", async ({ page }) => {
    await page.goto("/");
    await expect(dockTitle(page)).toHaveText("brightway-benchmarks");
    await expect(node(page, "p:brightway-benchmarks")).toHaveAttribute("aria-pressed", "true");
    await node(page, "p:brightway-benchmarks").focus();
    await page.keyboard.press("Escape");
    await expect(page.locator("#dockbody .rest-l")).toContainText("merged PRs");
    await expect(page).toHaveURL(/#sel=none/);

    await node(page, "l:oie-mines-paristech/lca_algebraic").click();
    await expect(dockTitle(page)).toHaveText("lca_algebraic");
    await expect(page.locator("#dockbody .dk-l a").first()).toContainText(/^#\d+ \S/);
    await expect(page.locator("#dockbody .dk-l time").first()).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  });

  test("the selection lives in the hash: reload restores it, and Back leaves the whole selection", async ({ page }) => {
    await page.goto("/#sel=none");
    await node(page, "p:sourceledger").click();
    await expect(dockTitle(page)).toHaveText("sourceledger");
    await page.reload();
    await expect(dockTitle(page)).toHaveText("sourceledger");
    for (const k of ["p:citesync", "p:jsonvet", "l:SALib/SALib"]) await node(page, k).click();
    await expect(page).toHaveURL(/#l=SALib/);
    await page.goBack();
    await expect(page).toHaveURL(/#sel=none/);
    await expect(page.locator("#dock.rest")).toBeVisible();
    await page.goForward();
    await expect(dockTitle(page)).toHaveText("SALib");
  });

  test("the first pin from the default state adds a history entry, later pins replace it", async ({ page }) => {
    await page.goto("/");
    await expect(dockTitle(page)).toHaveText("brightway-benchmarks");
    const entries = () => page.evaluate(() => history.length);
    const before = await entries();
    await node(page, "p:sourceledger").click();
    expect(await entries()).toBe(before + 1);
    await node(page, "p:citesync").click();
    expect(await entries()).toBe(before + 1);
    await page.goBack();
    await expect(page).toHaveURL(/#p=brightway-benchmarks/);
    await expect(dockTitle(page)).toHaveText("brightway-benchmarks");
  });

  test("the help link is a labelled target of at least 24px that opens the keys", async ({ page }) => {
    await page.goto("/");
    const help = page.getByRole("button", { name: "Keyboard and help" });
    const box = await help.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(24);
    expect(box?.width).toBeGreaterThanOrEqual(24);
    await help.click();
    await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
  });

  test("going Back to an earlier pin puts the one tab stop on it", async ({ page }) => {
    await page.goto("/#p=sourceledger");
    await page.goto("/#p=citesync");
    await expect(dockTitle(page)).toHaveText("citesync");
    await page.goBack();
    await expect(dockTitle(page)).toHaveText("sourceledger");
    await expect(node(page, "p:sourceledger")).toHaveAttribute("tabindex", "0");
    await expect(node(page, "p:citesync")).toHaveAttribute("tabindex", "-1");
  });

  test("the card's close button clears the selection and the hash, and the focus returns to the station", async ({
    page,
  }) => {
    await page.goto("/");
    await page.locator("#dock .x").click();
    await expect(page).toHaveURL(/#sel=none/);
    await expect(page.locator("#dock.rest")).toBeVisible();
    await expect(node(page, "p:brightway-benchmarks")).toBeFocused();
  });

  test("moving the mouse over the figure leaves the focus on a card link", async ({ page }) => {
    await page.goto("/");
    const link = page.getByRole("link", { name: "Read the story" });
    await link.focus();
    for (const [x, y] of [
      [600, 300],
      [1100, 300],
      [470, 380],
    ])
      await page.mouse.move(x, y);
    await expect(link).toBeFocused();
  });

  test("Right on a station with no libraries says so in the live region", async ({ page }) => {
    await page.goto("/#sel=none");
    await node(page, "p:io-notebook").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#live")).toHaveText("No libraries from io-notebook");
  });

  test("a key with Ctrl held does not clear the selection", async ({ page }) => {
    await page.goto("/#p=citesync");
    await page.keyboard.press("Control+Escape");
    await expect(dockTitle(page)).toHaveText("citesync");
    await page.keyboard.press("Escape");
    await expect(page.locator("#dock.rest")).toBeVisible();
  });

  test("paper mode draws a pinned card with one rule", async ({ page }) => {
    await page.goto("/#p=jsonvet&mode=paper");
    await expect(page.locator("#dock")).toHaveCSS("outline-style", "none");
    await expect(page.locator("#dock")).toHaveCSS("border-top-width", "1px");
  });

  test("opening with no selection shows the rest line, not the default card", async ({ page }) => {
    await page.goto("/#sel=none");
    await expect(page.locator("#dockbody .rest-l")).toContainText("merged PRs");
    await expect(page.locator("#dockbody h2")).toHaveCount(0);
  });

  test("every trunk count at rest carries its unit", async ({ page }) => {
    await page.goto("/#sel=none");
    const counts = await page.locator("svg.fig text.an").allTextContents();
    expect(counts.length).toBeGreaterThan(0);
    for (const c of counts) expect(c).toMatch(/^\d+ PRs?$/);
  });

  test("a route set pins a route, and the set is in the hash", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Work type", exact: true }).click();
    await page
      .getByRole("button", { name: /Performance/ })
      .first()
      .click();
    await expect(page).toHaveURL(/set=kind/);
    await expect(page.getByRole("button", { name: "Work type", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(dockTitle(page)).toHaveText("Performance work");
    await expect(page.getByRole("button", { name: "Family", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Theme", exact: true })).toHaveCount(0);
  });

  test("keyboard: Tab in, arrows along the spine, Right to a library, Home and End, Enter pins", async ({ page }) => {
    await page.goto("/#sel=none");
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute("data-k"));
    await page.locator("svg.fig [tabindex='0']").focus();
    const first = await focused();
    expect(first?.[0]).toMatch(/[sp]/);
    await page.keyboard.press("End");
    const last = await focused();
    expect(last).not.toBe(first);
    await page.keyboard.press("Home");
    expect(await focused()).toBe("s:collect");
    await page.keyboard.press("ArrowDown");
    const station = await focused();
    expect(station?.[0]).toBe("p");
    await page.keyboard.press("Enter");
    await expect(node(page, station as string)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("ArrowRight");
    expect((await focused())?.[0]).toMatch(/[ld]|p/);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/#sel=none/);
  });

  test("search: a miss quotes the query, and Escape clears it", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#q")).toHaveAccessibleName(/^Find on this map/);
    await page.locator("#q").focus();
    await page.keyboard.type("zzqx");
    await expect(page.locator("#dockbody")).toContainText("matches “zzqx”");
    await page.keyboard.press("Escape");
    await expect(page.locator("#q")).toHaveValue("");
  });

  test("every spine and library row is clickable within 8px of its centre", async ({ page }) => {
    await page.goto("/#sel=none");
    const keys = await page
      .locator("svg.fig g.node[data-k]")
      .evaluateAll((els) => els.map((e) => e.getAttribute("data-k")));
    expect(keys.length).toBeGreaterThan(40);
    const bad: string[] = [];
    for (const key of keys) {
      const target = node(page, key as string)
        .locator(".hit")
        .first();
      // The figure can be taller than the screen, and elementFromPoint sees only what is on it.
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();
      if (!box) continue;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      for (const dy of [-8, 8]) {
        const hit = await page.evaluate(
          ([x, y]) => document.elementFromPoint(x, y)?.closest("[data-k]")?.getAttribute("data-k"),
          [Math.min(cx, box.x + 40), cy + dy],
        );
        if (hit !== key) bad.push(`${key} at ${dy}: ${hit}`);
      }
    }
    expect(bad).toEqual([]);
  });

  test("interactive targets are at least 24px tall", async ({ page }) => {
    await page.goto("/");
    const small = await page
      .locator("svg.fig .hit")
      .evaluateAll((els) =>
        els
          .map((e) => ({ k: e.closest("[data-k]")?.getAttribute("data-k"), h: e.getBoundingClientRect().height }))
          .filter((r) => r.h < 24),
      );
    expect(small).toEqual([]);
  });

  test("the dock is available on arrival and a tall desktop shows the footer line", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".dockin")).toBeInViewport();
    await page.setViewportSize({ width: desktop.width, height: 1000 });
    const foot = await page.locator("#foot").boundingBox();
    expect((foot?.y ?? 0) + (foot?.height ?? 0)).toBeLessThanOrEqual(1000);
  });

  test("every card holds its text and buttons", async ({ page }) => {
    await page.goto("/");
    expect(await cardOverflows(page)).toEqual([]);
  });

  test("Paper mode is chosen by the toggle and kept", async ({ page }) => {
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    await page.getByRole("button", { name: "Dark mode" }).click();
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("light");
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");
  });

  test("no console errors and no third-party requests", async ({ page, baseURL }) => {
    const errors: string[] = [];
    const foreign: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("request", (r) => {
      if (!r.url().startsWith(baseURL as string) && !r.url().startsWith("data:")) foreign.push(r.url());
    });
    await page.goto("/");
    await node(page, "p:jsonvet").click();
    await page.getByRole("button", { name: "Built with", exact: true }).click();
    await expect(page.getByRole("button", { name: "Built with", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(errors).toEqual([]);
    expect(foreign).toEqual([]);
  });
});

for (const [width, height] of [
  [1280, 800],
  [1366, 768],
]) {
  test.describe(`compact desktop ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test("the figure shows, nothing scrolls sideways, no label overlaps another", async ({ page }) => {
      await page.goto("/#sel=none");
      await expect(page.locator("svg.fig")).toBeVisible();
      await expect(page.locator("#phone")).toBeHidden();
      const [sw, cw] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(sw).toBeLessThanOrEqual(cw);
      const clash = await page.evaluate(() => {
        // Firefox's client rect for SVG text takes in the glyphs' ink (3px a side), so the box comes from getBBox.
        const box = (t: SVGTextElement) => {
          const [b, m] = [t.getBBox(), t.getScreenCTM() as DOMMatrix];
          return new DOMRect(b.x * m.a + m.e, b.y * m.d + m.f, b.width * m.a, b.height * m.d);
        };
        const rects = [...document.querySelectorAll<SVGTextElement>("svg.fig text")]
          .filter((t) => t.textContent?.trim() && t.getBoundingClientRect().width > 0)
          .map((t) => ({ t: t.textContent?.trim(), r: box(t) }));
        const out: string[] = [];
        for (let i = 0; i < rects.length; i++)
          for (let j = i + 1; j < rects.length; j++) {
            const [a, b] = [rects[i].r, rects[j].r];
            if (a.left + 1 < b.right && b.left + 1 < a.right && a.top + 1 < b.bottom && b.top + 1 < a.bottom)
              out.push(`${rects[i].t} / ${rects[j].t}`);
          }
        return out;
      });
      expect(clash).toEqual([]);
    });

    test("the contribution chips end at least 24px before the library column", async ({ page }) => {
      await page.goto("/#sel=none&set=kind");
      const gap = await page.evaluate(() => {
        const chips = [...document.querySelectorAll<HTMLElement>('#ctrl [data-chips="kind"] .chip')];
        const lib = document.querySelector<SVGGraphicsElement>("svg.fig .fh") as SVGGraphicsElement;
        return lib.getBoundingClientRect().left - (chips.at(-1) as HTMLElement).getBoundingClientRect().right;
      });
      expect(gap).toBeGreaterThanOrEqual(24);
    });

    test("every card holds its text and buttons", async ({ page }) => {
      await page.goto("/");
      expect(await cardOverflows(page)).toEqual([]);
    });

    test("every station and the first and last library row stay in view and clear of the card when pinned", async ({
      page,
    }) => {
      await page.goto("/#sel=none");
      const keys = await page.evaluate(() => {
        const ns = [...document.querySelectorAll<SVGElement>("svg.fig .node")];
        const ys = (p: string) =>
          ns.filter((n) => n.dataset.k?.startsWith(p)).sort((a, b) => Number(a.dataset.y) - Number(b.dataset.y));
        const libs = ys("l:");
        return [...ys("p:"), libs[0], libs[libs.length - 1]].map((n) => n.dataset.k as string);
      });
      expect(keys).toEqual(expect.arrayContaining(["p:ie-agent-harness", "p:r9lab-vocabulary"]));
      for (const k of keys) await pinnedClear(page, k);
    });

    test("the arrow keys bring the last library row into view", async ({ page }) => {
      await page.goto("/#sel=none");
      const libs = await page.evaluate(() =>
        [...document.querySelectorAll<SVGElement>('svg.fig .node[data-k^="l:"]')]
          .sort((a, b) => Number(a.dataset.y) - Number(b.dataset.y))
          .map((n) => n.dataset.k as string),
      );
      await node(page, libs[libs.length - 3]).focus();
      for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowDown");
      await expect(node(page, libs[libs.length - 1])).toBeFocused();
      const inView = () =>
        page.evaluate(() => {
          const r = (document.activeElement as Element).getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight;
        });
      await expect.poll(inView).toBe(true);
    });

    test("resizing across a breakpoint keeps the page, the selection and the scroll", async ({ page }) => {
      await page.goto("/");
      await page.evaluate(() => {
        (window as unknown as { marker: number }).marker = 1;
      });
      await page.locator('svg.fig [data-k="l:SALib/SALib"]').click();
      await page.setViewportSize({ width: 1440, height: height });
      await expect(page.locator("svg.fig")).toHaveCount(1);
      await expect(page.locator("#dockbody h2")).toHaveText("SALib");
      await page.setViewportSize({ width, height });
      await expect(page.locator("#dockbody h2")).toHaveText("SALib");
      expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);
    });

    test("the rest state is one line of counts: no box and no close button", async ({ page }) => {
      await page.goto("/#sel=none");
      await expect(page.locator("#dock.rest")).toBeVisible();
      await expect(page.locator("#dock .x")).toBeHidden();
      await expect(page.locator("#dock")).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    });
  });
}

test.describe("without JavaScript", () => {
  test.use({ viewport: desktop, javaScriptEnabled: false });

  test("the figure, the pinned card and the table twin are in the page", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("svg.fig:visible")).toHaveCount(1);
    await expect(dockTitle(page)).toHaveText("brightway-benchmarks");
    await expect(page.locator("#foot")).toContainText("Counted ");
    await page.locator("#twin summary").click();
    await expect(page.locator("#twin table").first()).toBeVisible();
    await expect(page.locator("#twin").getByRole("link", { name: "jsonvet" })).toHaveAttribute(
      "href",
      "/projects/jsonvet/",
    );
  });
});

test.describe("phone", () => {
  test.use({ viewport: phone, hasTouch: true });

  test("no sideways scroll, rows are 44px, text is at least 12px", async ({ page }) => {
    await page.goto("/");
    const [sw, cw] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(sw).toBeLessThanOrEqual(cw);
    const heights = await page
      .locator("#acc .gh, #acc .pb")
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height).filter((h) => h > 0));
    expect(heights.length).toBeGreaterThan(6);
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(44);
    const tiny = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>(".sm .phone *")]
        .filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
        .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12 && e.getBoundingClientRect().width > 0)
        .map((e) => e.className || e.tagName),
    );
    expect(tiny).toEqual([]);
    await page.locator("#map-find summary").click();
    await expect(page.locator("#pq")).toHaveAccessibleName(/^Find on this map/);
  });

  test("a station opens its libraries, the card is a sheet, close and Back work", async ({ page }) => {
    await page.goto("/#p=citesync");
    await page.locator("#sheet .cls").click();
    await expect(page.locator("#sheet")).toBeHidden();
    await page.locator('#acc .pb[data-k="p:citesync"]').tap();
    await expect(page.locator("#sheet")).toBeVisible();
    await expect(page.locator("#sheet h2")).toContainText("citesync");
    await page.locator("#sheet .cls").click();
    await expect(page.locator("#sheet")).toBeHidden();
    await page.locator('#acc .pb[data-k="p:citesync"]').click();
    await expect(page.locator("#sheet")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#sheet")).toBeHidden();
  });

  test("a direct-improvements group is its own thing: grey with a station pinned, named for no project", async ({
    page,
  }) => {
    await page.goto("/#p=citesync");
    const direct = page.locator("#acc .loop.direct:visible");
    await expect(direct.first()).toBeVisible();
    for (const g of await direct.all()) {
      await expect(g).not.toHaveClass(/lit/);
      await expect(g).toHaveAttribute("aria-label", /on my own/);
    }
    await expect(page.getByRole("group", { name: /Contributed to 1, on my own/ })).toHaveCount(1);
  });

  test("a dataset row sits in the station of the project that reads or publishes it", async ({ page }) => {
    await page.goto("/#p=citesync");
    const row = page.locator('#acc .stn[data-stn="p:codemeta-drift"] .db', { hasText: "CodeMeta crosswalks" });
    await expect(row).toBeVisible();
    await expect(page.locator('#acc .stn[data-stn="p:citesync"] .db')).toHaveCount(0);
  });

  test("Back from an expanded library sheet does not bring an expanded sheet back", async ({ page }) => {
    await page.goto("/#p=citesync");
    await page.locator("#sheet .cls").click();
    await page.locator('#acc .pb[data-k="p:citesync"]').tap();
    await page.locator("#acc .loop .lb:visible").first().tap();
    await page.locator("#sheet .more").tap();
    await expect(page.locator("#sheet.open")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#sheet")).toBeHidden();
    await page.goForward();
    await expect(page.locator("#sheet")).toBeVisible();
    await expect(page.locator("#sheet.open")).toHaveCount(0);
  });
});

test.describe("transition to a project page", () => {
  test.use({ viewport: desktop });

  test("Read the story lands on the project, and no transition name is left behind", async ({ page }) => {
    await page.goto("/#p=jsonvet");
    await page.getByRole("link", { name: "Read the story" }).click();
    await expect(page).toHaveURL(/\/projects\/jsonvet\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("jsonvet");
    await expect(page.locator(".locator")).toBeVisible();
    const named = () =>
      page.evaluate(
        () => [...document.querySelectorAll<HTMLElement>("*")].filter((e) => e.style.viewTransitionName).length,
      );
    await expect.poll(named).toBe(0);
    expect(await page.evaluate(() => document.querySelectorAll(".sm-standin").length)).toBe(0);
  });

  test("without the navigation global, as in Safari before 26.2, Back still grows the station's stand-in", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "firefox", "Firefox has no cross-document view transitions");
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.addInitScript(() => {
      delete (Window.prototype as { navigation?: unknown }).navigation;
      delete (window as { navigation?: unknown }).navigation;
      // The names live only until the transition ends: record them once its pseudo-elements exist.
      addEventListener("pagereveal", (e) => {
        (e as Event & { viewTransition?: { ready: Promise<void> } }).viewTransition?.ready.then(() => {
          sessionStorage.setItem(
            "named",
            [...document.querySelectorAll<HTMLElement>("*")]
              .filter((el) => el.style.viewTransitionName)
              .map((el) => `${el.style.viewTransitionName}:${el.className}`)
              .join(" "),
          );
        });
      });
    });
    await page.goto("/#p=jsonvet");
    expect(await page.evaluate(() => "navigation" in window)).toBe(false);
    await page.getByRole("link", { name: "Read the story" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("jsonvet");
    // The forward transition records its own names once it is ready; clear them only after that.
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("named"))).toContain("node:project-head");
    await page.evaluate(() => sessionStorage.removeItem("named"));
    await page.goBack();
    await expect(dockTitle(page)).toHaveText("jsonvet");
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("named"))).toContain("node:sm-standin");
    expect(errors).toEqual([]);
  });

  test("the arrows walk along the spine, and the locator leads back to the map", async ({ page }) => {
    await page.goto("/projects/citesync/");
    const next = page.locator("a[rel=next]");
    const name = (await next.textContent())?.replace(/\s*→\s*/, "").trim() as string;
    await next.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await page.locator(".locator").click();
    await expect(page).toHaveURL(/\/#p=/);
    await expect(dockTitle(page)).toHaveText(name);
  });
});
