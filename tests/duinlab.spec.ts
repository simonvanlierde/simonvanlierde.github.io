import { readdir, readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { parse } from "yaml";

test("the app register contains exactly the duinlab hosts and exposes all three links without JavaScript", async ({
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

    const directory = page.getByRole("list", { name: "duinlab apps" });
    await expect(directory.getByRole("listitem")).toHaveCount(apps.length);
    for (const { title, demo, repo, path } of apps) {
      const row = directory
        .getByRole("listitem")
        .filter({ has: page.getByRole("link", { name: `Open ${title} ${new URL(demo).hostname}`, exact: true }) });
      await expect(row.getByRole("heading", { level: 2 }).getByRole("link")).toHaveAttribute("href", demo);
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
  test(`the app register is readable, keyboard reachable and passes axe in ${colorScheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/duinlab/");
    const first = page.getByRole("list", { name: "duinlab apps" }).getByRole("listitem").first();
    const firstApp = first.getByRole("link", { name: /Open / });

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(firstApp).toBeFocused();
    expect(await firstApp.evaluate((link) => getComputedStyle(link).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Tab");
    await expect(first.getByRole("link", { name: /Project details/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(first.getByRole("link", { name: /Source code/ })).toBeFocused();
    expect(await page.locator("main").evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(axe.violations).toEqual([]);
  });
}
