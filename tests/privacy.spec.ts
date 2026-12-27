import { expect, test } from "@playwright/test";

test("the privacy page names the hosts and has its own metadata", async ({ page }) => {
  await page.goto("/privacy/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await expect(page).toHaveTitle("Privacy | Simon van Lierde");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://simonvanlierde.com/privacy/");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.+/);
  const main = page.getByRole("main");
  await expect(main).toContainText("GitHub Pages hosts the site");
  for (const word of ["GitHub", "Cloudflare", "Dutch data protection authority"]) {
    await expect(main).toContainText(word);
  }
});

test("the notice says what leaves the browser and what this tab keeps", async ({ page }) => {
  await page.goto("/privacy/");
  const main = page.getByRole("main");
  for (const sentence of [
    "The work index is the exception: it puts what you type in the page address.",
    "The next request from that page, such as a reload or a link to another page here, sends it to GitHub Pages and Cloudflare.",
    "The last project you opened from the map stays in this tab, until you close it at the latest.",
    "processes every request, including your IP address.",
  ]) {
    await expect(main).toContainText(sentence);
  }
});

test("every page's footer links to the privacy page", async ({ page }) => {
  for (const path of ["/", "/cv/", "/archive/", "/notes/", "/privacy/"]) {
    await page.goto(path);
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "/privacy/",
    );
  }
});

test("the request map stacks without clipping at 320 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/privacy/");
  const path = page.getByRole("figure");
  const browser = await path.getByText("Your browser", { exact: true }).boundingBox();
  const ordinary = await path.getByText("Ordinary requests", { exact: true }).boundingBox();
  const failed = await path.getByText("If a request fails", { exact: true }).boundingBox();
  expect(ordinary?.y).toBeGreaterThan(browser?.y ?? Number.POSITIVE_INFINITY);
  expect(failed?.y).toBeGreaterThan(ordinary?.y ?? Number.POSITIVE_INFINITY);
  await expect(path.getByText(/Site files and the search index/)).toHaveCSS("font-size", "18px");
  expect(await path.evaluate((element) => element.scrollWidth)).toBe(
    await path.evaluate((element) => element.clientWidth),
  );
});

test.describe("reading the privacy notice", () => {
  test.use({ reducedMotion: "reduce" });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`explains each destination and supports keyboard navigation in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/privacy/");
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
      await page.keyboard.press("Enter");
      const main = page.getByRole("main");
      await expect(main).toBeFocused();
      const map = main.getByRole("figure");
      await expect(map.getByText("Ordinary requests")).toBeVisible();
      await expect(map.getByRole("link", { name: "network error report" })).toBeVisible();

      for (const link of await main.getByRole("link").all()) {
        await page.keyboard.press("Tab");
        await expect(link).toBeFocused();
        await expect(link).toHaveCSS("outline-style", "solid");
      }
    });
  }

  test("loads its page files only from the site and keeps the theme choice in local storage", async ({
    page,
    context,
  }) => {
    const origins = new Set<string>();
    context.on("request", (request) => origins.add(new URL(request.url()).origin));
    const response = await page.goto("/privacy/");
    expect(response?.headers()["set-cookie"]).toBeUndefined();
    await expect(page.getByRole("main")).toBeVisible();

    const toggle = page.getByRole("button", { name: "Dark mode", exact: true });
    await toggle.focus();
    await page.keyboard.press("Space");
    await expect(toggle).toBeFocused();
    const saved = await page.evaluate(() => localStorage.getItem("theme"));
    expect(saved).toMatch(/^(dark|light)$/);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", saved ?? "");
    expect(await context.cookies()).toEqual([]);
    expect([...origins]).toEqual([new URL(page.url()).origin]);
  });

  test("the request path, local storage explanation, and complaint link work without JavaScript", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    try {
      const page = await context.newPage();
      await page.goto("/privacy/");
      const main = page.getByRole("main");
      await expect(main.getByRole("figure")).toContainText("simonvanlierde.com");
      await expect(main.getByText(/not the apps or sites it links to/)).toBeVisible();
      await expect(main.getByText(/No search service receives what you type/)).toBeVisible();
      await expect(main.getByText(/shortcut stay here too/)).toBeVisible();
      await expect(main.getByText(/For a copy, correction or deletion of personal data/)).toBeVisible();
      await expect(main.getByRole("link", { name: "Dutch data protection authority" })).toHaveAttribute(
        "href",
        "https://autoriteitpersoonsgegevens.nl/en/submitting-a-tip-off-or-a-complaint-to-the-ap",
      );
      const dimensions = await page.locator("html").evaluate((root) => [root.scrollWidth, root.clientWidth]);
      expect(dimensions[0]).toBe(dimensions[1]);
    } finally {
      await context.close();
    }
  });
});
