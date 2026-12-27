import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { parse } from "yaml";
import { formatPeriod } from "../src/components/cvPeriod.ts";
import { listablePublications, PublicationSchema } from "../src/data/publications.ts";
import { talkProgrammes } from "../src/data/talkProgrammes.ts";
import { mergedPrCount } from "../src/data/upstream.ts";

// Read the export instead of hard-coding it, so the tests check the page against
// whatever was exported.
const cv = parse(readFileSync("src/data/cv-public.yaml", "utf8"));

// Reuse the real listing rule; tests/unit/publications.test.ts covers what it selects.
const publications = listablePublications((cv.publications ?? []).map((p: unknown) => PublicationSchema.parse(p)));

// Optional sections, each paired with the data that gates it.
const optionalSections: [string, unknown[]][] = [
  ["Publications", publications],
  ["Skills", cv.skills ?? []],
  ["Projects", cv.projects ?? []],
  ["Talks and training", [...(cv.talks ?? []), ...(cv.professional_development ?? [])]],
  ["Interests", cv.interests ?? []],
];

test.beforeEach(async ({ page }) => {
  await page.goto("/cv/");
});

test("renders every CV section the export carries, and no empty ones", async ({ page }) => {
  await expect(page).toHaveTitle(/CV \| Simon van Lierde/);
  // The h1 is the name, so a print or screenshot says whose CV it is.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simon van Lierde");

  // The schema requires these sections.
  for (const heading of ["Experience", "Education"]) {
    await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
  }

  // An optional section renders only when it has content, never as an empty heading.
  for (const [heading, items] of optionalSections) {
    await expect(page.getByRole("heading", { level: 2, name: heading })).toHaveCount(items.length > 0 ? 1 : 0);
  }
});

test("the page is dated from the export, machine-readably", async ({ page }) => {
  const stamps = await page
    .locator(".cv-updated time")
    .evaluateAll((els) => els.map((el) => ({ datetime: el.getAttribute("datetime"), text: el.textContent?.trim() })));
  // datetime must be the exact exported instant, not the rendered text.
  const expected = cv.exported
    ? [
        {
          datetime: cv.exported,
          text: new Date(cv.exported).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }),
        },
      ]
    : [];
  expect(stamps).toEqual(expected);
});

test("contact details render only what the export publishes", async ({ page }) => {
  const contact = page.getByRole("list", { name: "Contact", exact: true });
  await expect(contact).toContainText(cv.basics.location);

  // Without an exported address, the page must carry no mailto at all.
  const hrefs = await page.locator('a[href^="mailto:"]').evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  expect(hrefs.slice(0, 1)).toEqual(cv.basics.email ? [`mailto:${cv.basics.email}`] : []);
});

test("experience entries carry a role, an organisation, and a formatted period", async ({ page }) => {
  const [job] = cv.experience;
  const current = page.locator(".cv-entry").filter({ hasText: job.role });
  await expect(current.locator(".cv-entry__period")).toHaveText(formatPeriod(job.start, job.end));
  await expect(current.locator(".cv-entry__org")).toContainText(job.organization);
});

test("each talk lists its event and keeps any exported DOI", async ({ page }) => {
  for (const talk of cv.talks ?? []) {
    const entry = page.locator(".cv-entry").filter({ hasText: talk.event });
    await expect(entry).toHaveCount(1);
    const hrefs = await entry.getByRole("link").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    expect(hrefs.filter((href) => href?.startsWith("https://doi.org/"))).toEqual(
      talk.doi ? [`https://doi.org/${talk.doi}`] : [],
    );
  }
});

// The links match text in the exported CV, so a reworded export would drop them silently.
test("every programme link still matches the exported CV", async ({ page }) => {
  for (const [event, { href }] of Object.entries(talkProgrammes)) {
    const entry = page.locator(".cv-entry").filter({ hasText: event });
    await expect(entry.getByRole("link", { name: `for ${event}` })).toHaveAttribute("href", href);
  }
  await expect(page.getByRole("link", { name: "Utrecht HPC Spring School programme" })).toHaveAttribute(
    "href",
    "https://utrechtuniversity.github.io/hpc-spring-school/2026.html",
  );
});

// A missing PDF export would ship a download button that 404s.
test("the download link resolves to a real PDF", async ({ page, request }) => {
  const link = page.getByRole("link", { name: "Download as PDF" }).first();
  await expect(link).toHaveAttribute("href", "/files/simon-van-lierde-cv.pdf");

  const response = await request.get("/files/simon-van-lierde-cv.pdf");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/pdf");
});

test("the homepage links to the CV, and the CV links back", async ({ page }) => {
  // Reduced motion disables the cross-document view transition. Headless Chromium
  // suspends rendering during it, so the second click times out. A harness quirk only.
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The home page keeps its links behind a Menu button below 1120px.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await page.getByRole("link", { name: "Simon van Lierde", exact: true }).click();
  await expect(page).toHaveURL(/\/(#.*)?$/);

  await page.getByRole("navigation").getByRole("link", { name: "CV", exact: true }).click();
  await expect(page).toHaveURL(/\/cv\/$/);
});

// A leak in structured data has no visible symptom, so hold it to the page's gates.
for (const path of ["/", "/cv/"]) {
  test(`structured data on ${path} claims only what the page shows`, async ({ page }) => {
    await page.goto(path);
    const raw = await page.locator('script[type="application/ld+json"]').textContent();
    const data = JSON.parse(raw ?? "null");
    expect(data?.["@context"]).toBe("https://schema.org");

    const nodes: Record<string, unknown>[] = data["@graph"] ?? [data];
    const person = nodes.find((n) => n["@type"] === "Person");
    expect(person?.name).toBe(cv.basics.name);
    expect(person?.email).toBe(cv.basics.email ? `mailto:${cv.basics.email}` : undefined);
    // sameAs carries every profile link, the ones the page does not show included.
    expect([...((person?.sameAs ?? []) as string[])].sort()).toEqual(
      Object.values(cv.basics.links)
        .filter((url) => url !== cv.basics.links.website)
        .sort(),
    );

    // Every dated node's date is on its page: here only the CV's publications are dated (articles carry a
    // headline, software a name). The archive's dated project nodes are checked in e2e.spec.ts.
    const dated = nodes.filter((n) => "datePublished" in n);
    const works = dated.map((n) => n.headline ?? n.name);
    // Every listed work is by the owner, so each names the person node as an author.
    for (const work of dated) {
      expect(work.author as unknown[], String(work.headline ?? work.name)).toContainEqual({ "@id": person?.["@id"] });
    }
    expect(works).toEqual(path === "/cv/" ? publications.map((pub) => pub.title) : []);

    const pages = nodes.filter((n) => n["@type"] === "ProfilePage");
    expect(pages.map((n) => n.url)).toEqual([new URL(path, "https://simonvanlierde.com").href]);
    // The page belongs to the site node, and spoken languages are not subjects of expertise.
    expect(pages.map((n) => n.isPartOf)).toEqual([{ "@id": "https://simonvanlierde.com/#website" }]);
    const languages: string[] = cv.skills.find((group: { group: string }) => group.group === "Languages")?.items ?? [];
    expect(person?.knowsAbout).not.toEqual(expect.arrayContaining(languages.slice(0, 1)));
    expect(person?.knowsLanguage).toEqual(languages.map((item) => item.replace(/\s*\(.*\)$/, "")));
    expect(nodes.some((n) => n["@type"] === "WebSite")).toBe(path === "/");
  });
}

// The timeline lives only on /cv/; a homepage copy would be a second source of truth.
test("the homepage does not restate the CV timeline", async ({ page }) => {
  await expect(page.locator(".cv-entry")).not.toHaveCount(0);

  await page.goto("/");
  await expect(page.locator(".cv-entry")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: /Experience|Education/ })).toHaveCount(0);
});

test("the CV is marked current in the primary navigation", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(nav.getByRole("link", { name: "CV", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Work", exact: true })).not.toHaveAttribute("aria-current", "page");
});

test("the CV states the merged pull request count the upstream list holds", async ({ page }) => {
  await page.goto("/cv/");
  await expect(page.getByText(`(${mergedPrCount} merged pull requests in all)`)).toBeVisible();
});

test("experience and the PDF are in the first phone viewport without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await page.goto("/cv/");
  await expect(page.getByRole("link", { name: "Download as PDF" }).first()).toBeInViewport();
  await expect(page.getByRole("heading", { name: cv.experience[0].role, exact: false })).toBeInViewport();
  await page.close();
});

test("print keeps the CV header and profile without screen controls", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: cv.basics.name, level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Profile", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Download as PDF" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "CV sections" })).toHaveCount(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`CV section jump keeps keyboard focus visible in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.reload();
    const jump = page.getByRole("navigation", { name: "CV sections" }).getByRole("link", { name: "Education" });
    await jump.focus();
    await expect(jump).toBeFocused();
    expect(await jump.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#education-heading$/);
    const heading = page.getByRole("heading", { name: "Education", exact: true });
    await expect(heading).toBeFocused();
    expect(await heading.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(50);
    await page.getByText("Full profile", { exact: true }).click();
    const { violations } = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag22aa", "wcag21aa", "wcag2aa", "wcag2a"])
      .analyze();
    expect(violations).toEqual([]);
  });
}

test("the top profile opens by keyboard and the contribution link reaches its evidence", async ({ page }) => {
  const profile = page.getByRole("region", { name: "Profile", exact: true });
  const summary = profile.getByText("Full profile", { exact: true });
  await expect(profile.getByText(cv.profile, { exact: true })).toBeHidden();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(profile.getByText(cv.profile, { exact: true })).toBeVisible();
  expect(await summary.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await expect(page.getByRole("link", { name: "Upstream fixes and releases" })).toHaveAttribute(
    "href",
    "/archive/#upstream-heading",
  );
  for (const interest of cv.interests ?? []) {
    await expect(page.getByRole("listitem").filter({ hasText: interest })).toBeVisible();
  }
});
