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

/** Pins the last station on the spine and the lowest library row, as a visitor would: from the rest state, scrolling to reach it. */
async function pinnedStaysClear(page: Page, key: "p" | "l") {
  await page.goto("/#sel=none");
  const k = await page.evaluate((kind) => {
    const ns = [...document.querySelectorAll<SVGElement>(`svg.fig .node[data-k^="${kind}:"]`)];
    return ns.sort((a, b) => Number(b.dataset.y) - Number(a.dataset.y))[0].dataset.k as string;
  }, key);
  const el = page.locator(`svg.fig [data-k="${k}"]`);
  await el.scrollIntoViewIfNeeded();
  await el.click();
  await page.waitForTimeout(900); // the smooth scroll
  const [box, dock] = await Promise.all([el.boundingBox(), page.locator(".dockin").boundingBox()]);
  const vh = page.viewportSize()?.height ?? 0;
  expect(box?.y).toBeGreaterThanOrEqual(0);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(vh);
  const clear =
    (box?.x ?? 0) + (box?.width ?? 0) <= (dock?.x ?? 0) ||
    (box?.x ?? 0) >= (dock?.x ?? 0) + (dock?.width ?? 0) ||
    (box?.y ?? 0) + (box?.height ?? 0) <= (dock?.y ?? 0);
  expect(clear, `${k} sits under the card`).toBe(true);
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

  test("the selection lives in the hash: reload and Back restore it", async ({ page }) => {
    await page.goto("/#p=sourceledger");
    await expect(dockTitle(page)).toHaveText("sourceledger");
    await page.reload();
    await expect(dockTitle(page)).toHaveText("sourceledger");
    await node(page, "p:citesync").click();
    await expect(dockTitle(page)).toHaveText("citesync");
    await expect(page).toHaveURL(/#p=citesync/);
    await page.goBack();
    await expect(dockTitle(page)).toHaveText("sourceledger");
    await page.goForward();
    await expect(dockTitle(page)).toHaveText("citesync");
  });

  test("a route set pins a route, and the set is in the hash", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Contribution" }).click();
    await page
      .getByRole("button", { name: /Performance/ })
      .first()
      .click();
    await expect(page).toHaveURL(/set=kind/);
    await expect(dockTitle(page)).toHaveText("Performance work");
    await expect(page.getByRole("tab", { name: "Family" })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Theme" })).toHaveCount(0);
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
    await page.keyboard.press("/");
    await expect(page.locator("#q")).toBeFocused();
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
      const box = await node(page, key as string)
        .locator(".hit")
        .first()
        .boundingBox();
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

  test("the figure needs no scroll to show the dock and the footer line", async ({ page }) => {
    await page.goto("/");
    const foot = await page.locator("#foot").boundingBox();
    expect((foot?.y ?? 0) + (foot?.height ?? 0)).toBeLessThanOrEqual(desktop.height);
  });

  test("every card holds its text and buttons", async ({ page }) => {
    await page.goto("/");
    expect(await cardOverflows(page)).toEqual([]);
  });

  test("Paper mode is chosen by the toggle and kept", async ({ page }) => {
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    await page.locator("[data-theme-set=light]").click();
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
    await page.getByRole("tab", { name: "Stack" }).click();
    await page.waitForTimeout(300);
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
        const rects = [...document.querySelectorAll<SVGTextElement>("svg.fig text")]
          .filter((t) => t.textContent?.trim() && t.getBoundingClientRect().width > 0)
          .map((t) => ({ t: t.textContent?.trim(), r: t.getBoundingClientRect() }));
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

    test("the pinned card is fully inside the viewport, also for a library and after scrolling", async ({ page }) => {
      await page.goto("/");
      const inside = async () => {
        const box = await page.locator("#dock").boundingBox();
        expect(box?.y).toBeGreaterThanOrEqual(0);
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(height);
      };
      await expect(page.locator("#dockbody h2")).toHaveText("brightway-benchmarks");
      await inside();
      await page.locator('svg.fig [data-k="l:oie-mines-paristech/lca_algebraic"]').click();
      await expect(page.locator("#dockbody h2")).toHaveText("lca_algebraic");
      await inside();
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(150);
      await inside();
    });

    test("every card holds its text and buttons", async ({ page }) => {
      await page.goto("/");
      expect(await cardOverflows(page)).toEqual([]);
    });

    test("pinning the last station and the last library row brings it clear of the card", async ({ page }) => {
      await pinnedStaysClear(page, "p");
      await pinnedStaysClear(page, "l");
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
    await expect(page.locator("#foot")).toContainText("Counted 20");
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
});

test.describe("transition to a project page", () => {
  test.use({ viewport: desktop });

  test("Read the story lands on the project, and no transition name is left behind", async ({ page }) => {
    await page.goto("/#p=jsonvet");
    await page.getByRole("link", { name: "Read the story" }).click();
    await expect(page).toHaveURL(/\/projects\/jsonvet\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("jsonvet");
    await expect(page.locator(".locator")).toBeVisible();
    await page.waitForTimeout(600);
    const left = await page.evaluate(
      () => [...document.querySelectorAll<HTMLElement>("*")].filter((e) => e.style.viewTransitionName).length,
    );
    expect(left).toBe(0);
    expect(await page.evaluate(() => document.querySelectorAll(".sm-standin").length)).toBe(0);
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
