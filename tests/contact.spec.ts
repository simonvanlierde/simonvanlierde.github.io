import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the address and bug-report route are usable without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.goto(`${baseURL}/contact/`);
    const main = page.getByRole("main");
    const email = main.locator('a[href^="mailto:"]');
    await expect(email).toBeVisible();
    await expect(email).toHaveAttribute("href", `mailto:${(await email.textContent())?.trim()}`);
    const box = await email.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    const index = main.getByRole("link", { name: "work index" });
    await expect(index).toHaveAttribute("href", "/archive/");
    await index.click();
    await expect(page.getByRole("heading", { name: "Work index", exact: true })).toBeVisible();
  } finally {
    await page.close();
  }
});

for (const theme of ["dark", "light"] as const) {
  test(`contact is readable and keyboard navigable in ${theme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((choice) => localStorage.setItem("theme", choice), theme);
    await page.goto("/contact/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator('main a[href^="mailto:"]')).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "work index" })).toBeFocused();
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
    await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
    const results = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
