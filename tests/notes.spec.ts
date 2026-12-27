import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const POST = "/notes/hub-and-spoke-observability/";

test("the feed is valid RSS with the post as an item", async ({ request }) => {
  const res = await request.get("/notes/rss.xml");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toMatch(/xml/);
  const xml = await res.text();
  expect(xml).toContain('<rss version="2.0"');
  expect(xml).toContain('<atom:link href="https://simonvanlierde.com/notes/rss.xml" rel="self"');
  expect(xml).toContain(`<link>https://simonvanlierde.com${POST}</link>`);
  expect(xml).toMatch(/<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} 00:00:00 GMT<\/pubDate>/);
});

test("the post page, the notes index and the landing page link to each other", async ({ page }) => {
  await page.goto(POST);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Hub-and-spoke observability/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://simonvanlierde.com${POST}`);
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    "href",
    "/notes/rss.xml",
  );
  await expect(
    page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Notes", exact: true }),
  ).toHaveAttribute("aria-current", "location");

  await page.getByRole("link", { name: "All notes" }).click();
  await expect(page).toHaveURL(/\/notes\/$/);
  await expect(page.getByRole("link", { name: /Hub-and-spoke observability/ })).toHaveAttribute("href", POST);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Notes", exact: true }).click();
  await expect(page.getByRole("link", { name: /Hub-and-spoke observability/ })).toHaveAttribute("href", POST);
});

test("the sitemap lists the notes index and each note", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("<loc>https://simonvanlierde.com/notes/</loc>");
  expect(xml).toContain(`<loc>https://simonvanlierde.com${POST}</loc>`);
});

// With `defaultColor: false`, Shiki writes each token's colours as --shiki-light and --shiki-dark
// only, and the site's CSS picks one, so the theme toggle switches code too.
test("fenced code follows the colour scheme", async ({ page }) => {
  const token = async (scheme: "light" | "dark") => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.addInitScript((t) => localStorage.setItem("theme", t), scheme);
    await page.goto(POST);
    return page
      .locator("pre.astro-code span[style*='--shiki-light']")
      .first()
      .evaluate((el, s) => {
        // The variable as the browser resolves it, next to the colour the token gets.
        const probe = document.createElement("span");
        probe.style.color = getComputedStyle(el).getPropertyValue(`--shiki-${s}`);
        document.body.append(probe);
        return [getComputedStyle(el).color, getComputedStyle(probe).color];
      }, scheme);
  };
  const [light, lightVar] = await token("light");
  const [dark, darkVar] = await token("dark");
  expect(light).toBe(lightVar);
  expect(dark).toBe(darkVar);
  expect(light).not.toBe(dark);
});

test("every feed item appears in the dated index and opens without JavaScript", async ({
  browser,
  baseURL,
  request,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const xml = await (await request.get("/notes/rss.xml")).text();
  await page.goto("/notes/");
  const feed = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, "text/xml");
    return Array.from(doc.querySelectorAll("item"), (item) => ({
      path: new URL(item.querySelector("link")?.textContent ?? "").pathname,
      date: new Date(item.querySelector("pubDate")?.textContent ?? "").toISOString().slice(0, 10),
    }));
  }, xml);
  expect(feed.length).toBeGreaterThan(0);
  const rows = page.locator("main section li");
  const entries = await rows.evaluateAll((items) =>
    items.map((item) => ({
      path: item.querySelector("a")?.getAttribute("href"),
      date: item.querySelector("time")?.getAttribute("datetime"),
      year: item.closest("section")?.querySelector("h2")?.textContent?.trim(),
    })),
  );
  expect(entries).toEqual(feed.map((entry) => ({ ...entry, year: entry.date.slice(0, 4) })));
  expect(feed.map(({ date }) => date)).toEqual(
    feed
      .map(({ date }) => date)
      .sort()
      .reverse(),
  );
  for (const { path, date } of feed) {
    await expect(page.locator(`main a[href="${path}"]`)).toBeVisible();
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("article time")).toHaveAttribute("datetime", date);
    await expect(page.locator("article .note__body > p").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.getByRole("link", { name: "All notes", exact: true }).click();
    await expect(page).toHaveURL(/\/notes\/$/);
  }
  await page.close();
});

for (const theme of ["light", "dark"] as const) {
  test(`Notes keyboard path and contrast in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/notes/");
    const post = page.locator(`main a[href="${POST}"]`);
    await post.focus();
    await expect(post).toBeFocused();
    expect(await post.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
    const audit = async () => {
      const { violations } = await new AxeBuilder({ page })
        .include("main")
        .withTags(["wcag22aa", "wcag21aa", "wcag2aa", "wcag2a"])
        .analyze();
      expect(violations).toEqual([]);
    };
    await audit();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${POST}$`));
    await page.getByText("On this page", { exact: true }).click();
    await audit();
    const back = page.getByRole("link", { name: "All notes", exact: true });
    await back.focus();
    await expect(back).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/notes\/$/);
  });
}

test("the article starts with a way back and keeps its source links in print", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(POST);
  const back = page.getByRole("link", { name: "All notes", exact: true });
  const adr = page.getByRole("link", { name: "ADR 0002", exact: true });
  await expect(back).toBeInViewport();
  await expect(adr).toHaveAttribute(
    "href",
    "https://github.com/CMLPlatform/monitoring/blob/main/docs/adr/0002-hub-and-spoke-observability.md",
  );
  await page.emulateMedia({ media: "print" });
  await expect(back).toBeHidden();
  await expect(adr).toBeVisible();
});

test("long notes expose contents and the monitoring diagram without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await page.goto(POST);
  await expect(page.getByText(/About \d+ min read/)).toBeVisible();
  const summary = page.getByText("On this page", { exact: true });
  await summary.focus();
  await page.keyboard.press("Enter");
  const contents = page.getByRole("navigation", { name: "On this page" });
  await expect(contents).toBeVisible();
  await contents.getByRole("link", { name: "The setup", exact: true }).click();
  await expect(page).toHaveURL(/#the-setup$/);
  await expect(page.getByRole("img", { name: /Project telemetry flows into the hub/ })).toBeVisible();
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect(page).toHaveURL(/#main$/);
  await page.close();
});

test("table cells never split a word across lines on a phone", async ({ page, request }) => {
  const xml = await (await request.get("/notes/rss.xml")).text();
  const paths = [...xml.matchAll(/<link>https:\/\/simonvanlierde\.com(\/notes\/.+?)<\/link>/g)].map((m) => m[1]);
  expect(paths).toContain(POST);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of paths) {
      await page.goto(path);
      const split = await page.locator(".note__body").evaluate((body) => {
        // A narrow label column beside long text, so the check holds whichever notes carry a table.
        body.insertAdjacentHTML(
          "beforeend",
          `<table><thead><tr><th>In the lab</th><th>In the project</th></tr></thead><tbody>
          <tr><td>Onboarding notes</td><td>Short instructions the agent reads before it starts (<code>AGENTS.md</code>).</td></tr>
          <tr><td>Calibration</td><td>The same checks run again on a server when changes are shared (continuous integration, or CI).</td></tr>
          </tbody></table>`,
        );
        const words: string[] = [];
        for (const cell of body.querySelectorAll("th, td")) {
          const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const text = walker.currentNode.textContent ?? "";
            for (const word of text.matchAll(/[\p{L}\p{N}]+/gu)) {
              const range = document.createRange();
              range.setStart(walker.currentNode, word.index);
              range.setEnd(walker.currentNode, word.index + word[0].length);
              if (new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size > 1) words.push(word[0]);
            }
          }
        }
        return words;
      });
      expect(split, `${path} at ${width}px`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});
