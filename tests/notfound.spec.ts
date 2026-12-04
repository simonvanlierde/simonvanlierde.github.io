import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const oldR9labPath = "/projects/relab/";
const recoveryName = "Ways to get back";

test("the 404 suggests the current project without redirecting the old slug", async ({ page }) => {
  const response = await page.goto(oldR9labPath);
  expect(response?.status()).toBe(404);
  await expect(page).toHaveURL(new RegExp(`${oldR9labPath}$`));
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  const match = page.getByRole("navigation", { name: recoveryName }).getByRole("link", { name: /^R9lab\b/ });
  await expect(match).toHaveAttribute("href", "/projects/r9lab/");
  await expect(match).toHaveText(/Formerly ReLab/);
  await match.click();
  await expect(page).toHaveURL(/\/projects\/r9lab\/$/);
  await expect(page.getByRole("heading", { name: "R9lab", level: 1 })).toBeVisible();
});

test("project anchors copied into a path get exact matches only", async ({ page }) => {
  const recovery = page.getByRole("navigation", { name: recoveryName });
  await page.goto("/archive/project-brightway-benchmarks/");
  await expect(recovery.getByRole("link", { name: /^brightway-benchmarks\b/ })).toHaveAttribute(
    "href",
    "/projects/brightway-benchmarks/",
  );
  expect((await page.goto("/archive/project-brightway-benchmarks-old/"))?.status()).toBe(404);
  await expect(recovery.getByRole("link", { name: /^brightway-benchmarks\b/ })).toHaveCount(0);
  await expect(recovery.getByRole("link", { name: /^Work index\b/ })).toBeVisible();
});

test("the project- prefix is kept when it is part of the project's name", async ({ page }) => {
  for (const path of ["/projects/PROJECT-TEMPLATES/", "/archive/project-project-templates/"]) {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(
      page.getByRole("navigation", { name: recoveryName }).getByRole("link", { name: /^project-templates\b/ }),
    ).toHaveAttribute("href", "/projects/project-templates/");
  }
});

test("an unknown path serves the 404 page with a link to the system map", async ({ page }) => {
  expect((await page.goto("/no-such-page/"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That page does not exist");
  const map = page.getByRole("navigation", { name: recoveryName }).getByRole("link", { name: /^System map\b/ });
  await expect(map).toHaveAttribute("href", "/");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("find the old project's current page through the work index", async ({ page }) => {
    expect((await page.goto(oldR9labPath))?.status()).toBe(404);
    await page
      .getByRole("navigation", { name: recoveryName })
      .getByRole("link", { name: /^Work index\b/ })
      .click();
    await expect(page).toHaveURL(/\/archive\/$/);
    await expect(page.getByRole("link", { name: /^R9lab\b/ }).first()).toHaveAttribute("href", "/projects/r9lab/");
  });

  test("the notes index is reachable without search", async ({ page }) => {
    await page.goto("/no-such-page/");
    await page
      .getByRole("navigation", { name: recoveryName })
      .getByRole("link", { name: /^Browse notes\b/ })
      .click();
    await expect(page).toHaveURL(/\/notes\/$/);
  });
});

for (const colorScheme of ["dark", "light"] as const) {
  test(`known-link recovery is keyboard accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto(oldR9labPath);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    const recovery = page.getByRole("navigation", { name: recoveryName });
    const suggestion = recovery.getByRole("link", { name: /^R9lab\b/ });
    await expect(suggestion).toBeFocused();
    await expect(suggestion).toHaveCSS("outline-style", "solid");
    expect((await suggestion.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Tab");
    await expect(recovery.getByRole("link", { name: /^Work index\b/ })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
  });
}
