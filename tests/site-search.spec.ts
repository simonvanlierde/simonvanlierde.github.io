import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("search loads lazily and keeps the query while changing scopes", async ({ page }) => {
  const transfers: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/pagefind/")) transfers.push(request.url());
  });
  await page.goto("/cv/");
  await page.keyboard.press("/");
  const search = page.getByRole("dialog", { name: "Search the site" });
  const input = search.getByRole("searchbox", { name: "Search query" });
  await expect(input).toBeFocused();
  expect(transfers).toEqual([]);

  await input.fill("benchmark");
  await search.getByRole("combobox", { name: "Search in", exact: true }).selectOption("Project");
  await search.locator("#site-search-stage").selectOption("model-and-assess");
  await expect(input).toHaveValue("benchmark");
  await expect(search.getByRole("link", { name: /brightway-benchmarks/i }).first()).toBeVisible();
  expect(transfers.length).toBeGreaterThan(0);

  await search.getByRole("combobox", { name: "Search in", exact: true }).selectOption("Note");
  await expect(search.locator("#site-search-stage")).toBeHidden();
  await input.fill("hub-and-spoke monitoring");
  const note = search.getByRole("link", { name: /hub.and.spoke/i }).first();
  await expect(note).toBeVisible();
  await note.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/notes\/hub-and-spoke-observability\/$/);
  await page.goBack();
  await page.getByRole("button", { name: "Search the site" }).click();
  await expect(input).toHaveValue("hub-and-spoke monitoring");
  await expect(search.getByRole("combobox", { name: "Search in" })).toHaveValue("Note");
});

for (const colorScheme of ["dark", "light"] as const) {
  test(`search opens by keyboard, recovers from a miss and restores focus (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/archive/");
    const trigger = page.getByRole("button", { name: "Search the site" });
    await trigger.focus();
    await page.keyboard.press("Space");
    const search = page.getByRole("dialog", { name: "Search the site" });
    const input = search.getByRole("searchbox", { name: "Search query" });
    await expect(input).toBeFocused();
    await page.keyboard.press("/");
    await expect(input).toHaveValue("/");
    await input.fill("zxqnotasiteword");
    await expect(search.getByRole("status")).toContainText("No results for");
    await expect(search.getByRole("link", { name: "the work index" })).toBeVisible();
    await search.getByRole("button", { name: "Clear" }).click();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("");
    await input.fill("brightway");
    await expect(search.getByRole("status")).toContainText(/\d+ results?/);
    const results = await new AxeBuilder({ page })
      .include("#site-search")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(search).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}

test("an unavailable search still links to work and notes", async ({ page }) => {
  await page.route("**/pagefind/pagefind.js", (route) => route.abort());
  await page.goto("/no-such-page/");
  await page.getByRole("button", { name: "Search the site" }).click();
  const search = page.getByRole("dialog", { name: "Search the site" });
  await search.getByRole("searchbox").fill("brightway");
  await expect(search.getByRole("status")).toContainText("Search is unavailable");
  await search.getByRole("link", { name: "the work index" }).click();
  await expect(page).toHaveURL(/\/archive\/$/);
});

test("without JavaScript, the map retains navigation and search links to notes", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(nav.getByRole("link", { name: "Index" })).toBeVisible();
  await page.getByRole("link", { name: "Search the site" }).click();
  await expect(page).toHaveURL(/\/notes\/$/);
  await page.close();
});

test("the single-key shortcut can be turned off across pages", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("/");
  const search = page.getByRole("dialog", { name: "Search the site" });
  await search.getByRole("checkbox", { name: /Open search with/ }).uncheck();
  await search.getByRole("button", { name: "Close search" }).click();
  await page.goto("/cv/");
  await page.keyboard.press("/");
  await expect(search).toBeHidden();
  const trigger = page.getByRole("button", { name: "Search the site" });
  await expect(trigger).not.toHaveAttribute("aria-keyshortcuts", "/");
  await trigger.click();
  await expect(search.getByRole("searchbox")).toBeFocused();
});

test("a slash typed with Shift, as on German and Nordic keyboards, opens search", async ({ page }) => {
  await page.goto("/cv/");
  await page.locator("body").dispatchEvent("keydown", { key: "/", code: "Digit7", shiftKey: true });
  await expect(page.getByRole("dialog", { name: "Search the site" })).toBeVisible();
});

for (const library of ["pymrio", "bw2io"]) {
  test(`${library} finds the map and the work index, with their cells kept apart`, async ({ page }) => {
    await page.goto("/cv/");
    const content = await page.evaluate(async (query) => {
      const path = "/pagefind/pagefind.js";
      const { results } = await (await import(path)).search(query);
      const entries: { url: string; content: string }[] = await Promise.all(
        results.map((hit: { data(): Promise<unknown> }) => hit.data()),
      );
      return Object.fromEntries(entries.map((entry) => [entry.url, entry.content]));
    }, library);
    expect(content["/"]).toContain("Project Stage Work type");
    expect(content["/archive/"]).toContain("Item Connections");
    // Two PR numbers, a name and its type, a count and its date, a name and its proof link, two download links.
    expect(content["/archive/"]).not.toMatch(
      /#\d+#\d|\S(Project|Library|Dataset) ·|[a-z]\d{4}-\d\d-\d\d|\d{4}-\d\d-\d\d\w|\SEvidence|APABibTeX/,
    );
  });
}
