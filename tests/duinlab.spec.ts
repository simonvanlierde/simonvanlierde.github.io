import { readdir, readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { parse } from "yaml";

test("the launch board exposes every duinlab app, its project details and source without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const catalog = new URL("../src/content/projects/", import.meta.url);
  const files = (await readdir(catalog)).filter((file) => file.endsWith(".md"));
  const apps: { title: string; demo: string; repo: string; path: string }[] = [];
  for (const file of files) {
    const { title, demo, repo } = parse((await readFile(new URL(file, catalog), "utf8")).split("---")[1]);
    if (typeof demo !== "string") continue;
    const host = new URL(demo).hostname.split(".");
    if (host.length > 2 && host.slice(-2).join(".") === "duinlab.nl" && host.at(-3) !== "home") {
      apps.push({ title, demo, repo, path: `/projects/${file.slice(0, -3)}/` });
    }
  }

  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    const response = await page.goto("/duinlab/");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "duinlab", level: 1 })).toBeVisible();
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://simonvanlierde.com/duinlab/");

    const directory = page.getByRole("main");
    await expect(directory.getByRole("heading", { level: 2 })).toHaveText(["Everyday", "Play", "Research"]);
    await expect(directory.getByRole("listitem")).toHaveCount(apps.length);
    for (const { title, demo, repo, path } of apps) {
      const row = directory.getByRole("listitem").filter({
        has: page.getByRole("link", { name: new RegExp(`Open ${title}$`) }),
      });
      const open = row.getByRole("heading", { level: 3 }).getByRole("link");
      await expect(open).toHaveAttribute("href", demo);
      expect((await open.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      await expect(row.getByRole("link", { name: `Project details for ${title}`, exact: true })).toHaveAttribute(
        "href",
        path,
      );
      await expect(row.getByRole("link", { name: `Source code for ${title}`, exact: true })).toHaveAttribute(
        "href",
        repo,
      );
    }
  } finally {
    await context.close();
  }
});

for (const colorScheme of ["dark", "light"] as const) {
  test(`the launch board is readable, keyboard reachable and passes axe in ${colorScheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/duinlab/");

    const firstApp = page.getByRole("link", { name: "Remember where you parked your bike Open bikespot" });

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(firstApp).toBeFocused();
    expect(await firstApp.evaluate((link) => getComputedStyle(link).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Project details for bikespot" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Source code for bikespot" })).toBeFocused();
    expect(await page.locator("main").evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(axe.violations).toEqual([]);
  });
}
