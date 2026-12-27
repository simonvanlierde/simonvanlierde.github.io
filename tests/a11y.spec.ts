import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Wait for animations to finish. axe samples colours once, so a scan
 * mid-transition reads half-blended values and reports false contrast failures.
 */
async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, {
      timeout: 2000,
    })
    .catch(() => {
      /* A permanent animation would be a finding of its own; don't hide it here. */
    });
}

// The claim in docs/accessibility.md: WCAG 2.2 A and AA, plus axe's best practices.
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Assert on violations only. axe reports SVG `<text>` contrast (chart axis labels)
// as `incomplete` because it cannot resolve SVG backgrounds; that is not a failure.
async function axeViolations(page: Page) {
  await settle(page);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return violations.map(
    (v) => `${v.id} (${v.nodes.length}): ${v.help} — ${v.nodes.map((node) => node.target.join(" ")).join(", ")}`,
  );
}

// Each colour scheme has its own tokens, and linting cannot catch contrast.
for (const colorScheme of ["light", "dark"] as const) {
  for (const path of [
    "/",
    "/cv/",
    "/archive/",
    "/notes/",
    "/notes/hub-and-spoke-observability/",
    "/privacy/",
    "/contact/",
    "/vocab/",
    "/projects/r9lab/",
    "/projects/jsonvet/",
    "/no-such-page/",
  ]) {
    test(`no axe violations on load (${path}, ${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      expect(await axeViolations(page)).toEqual([]);
    });
  }
}

// Narrow screens exercise the responsive shell and content.
for (const path of ["/", "/cv/", "/archive/", "/notes/hub-and-spoke-observability/"]) {
  test(`no axe violations on a phone (${path})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    expect(await axeViolations(page)).toEqual([]);
  });
}

for (const [width, colorScheme] of [
  [1440, "dark"],
  [390, "light"],
] as const) {
  test(`the work index filters pass axe at ${width}px in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/archive/");
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Filter work" })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });
}

// The r9lab page always has the chart, so a missing "Components" button fails the scan of its state.
async function pressComponents(page: Page) {
  const parts = page.getByRole("button", { name: "Components" });
  await expect(parts).toHaveCount(1);
  await expect(async () => {
    await parts.click();
    await expect(parts).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass();

  // Let the segment's 120ms background fade finish (see settle()).
  await parts.evaluate(
    (el) =>
      new Promise((resolve) => {
        el.addEventListener("transitionend", resolve, { once: true });
        setTimeout(resolve, 400);
      }),
  );
}

// Scan states a first-paint scan never reaches: another
// chart measure, and the light theme reached through the toggle.
test("no axe violations after interaction", async ({ page }) => {
  await page.goto("/projects/r9lab/");
  await pressComponents(page);

  const toggle = page.getByRole("button", { name: "Dark mode" });
  const pressed = await toggle.getAttribute("aria-pressed");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", String(pressed !== "true"));
  await page.evaluate(() => document.scrollingElement?.scrollTo(0, 0));

  expect(await axeViolations(page)).toEqual([]);
});

// The home figure in each state a first-paint scan never reaches: a library pinned, a route pinned, paper mode, a miss.
test("no axe violations on the home figure in its other states", async ({ page }) => {
  // Four full axe scans take about 20 s alone and pass the 30 s limit when the whole suite runs in parallel.
  test.slow();
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const hash of ["#l=lca_algebraic", "#set=kind&r=performance", "#p=jsonvet&mode=paper", "#sel=none"]) {
    await page.goto(`/${hash}`);
    expect(await axeViolations(page), hash).toEqual([]);
  }
  await page.keyboard.press("/");
  await page.keyboard.type("zzqx");
  expect(await axeViolations(page), "no match").toEqual([]);
});
