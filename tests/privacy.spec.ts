import { expect, test } from "@playwright/test";

test("the privacy page names the hosts and has its own metadata", async ({ page }) => {
  await page.goto("/privacy/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await expect(page).toHaveTitle("Privacy | Simon van Lierde");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://simonvanlierde.com/privacy/");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.+/);
  const main = page.getByRole("main");
  await expect(main).toContainText("GitHub Pages hosts the site");
  for (const word of ["GitHub", "Cloudflare", "Autoriteit Persoonsgegevens"]) {
    await expect(main).toContainText(word);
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

test("the sitemap lists the privacy page", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("<loc>https://simonvanlierde.com/privacy/</loc>");
});

test("the request path points toward the destination at 320 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/privacy/");
  const path = page.getByRole("figure");
  const browser = await path.getByText("Your browser", { exact: true }).boundingBox();
  const destination = await path.getByText("simonvanlierde.com", { exact: true }).boundingBox();
  expect(destination?.y).toBeGreaterThan(browser?.y ?? Number.POSITIVE_INFINITY);
  await expect(path.locator("svg")).not.toHaveCSS("transform", "none");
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
      await expect(main.getByRole("figure")).toContainText("requests files from");
      await expect(main.getByRole("heading", { name: "Theme preference" })).toBeVisible();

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
      await expect(main.getByText(/If you change the theme, your browser saves that choice/)).toBeVisible();
      await expect(main.getByText(/search shortcut, your browser saves that choice/)).toBeVisible();
      await expect(main.getByText(/no search service receives your query/)).toBeVisible();
      await expect(main.getByText(/query and filters in the previous page’s history entry/)).toBeVisible();
      await expect(main.getByRole("link", { name: "Autoriteit Persoonsgegevens" })).toHaveAttribute(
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
