import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";
import { expect, type Locator, test } from "@playwright/test";
import { parse } from "yaml";
import { pinnedSource } from "../scripts/evidence.mjs";

// Read the export instead of restating it (see tests/cv.spec.ts).
const cv = parse(readFileSync("src/data/cv-public.yaml", "utf8"));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("renders the page shell: title, main landmark, single h1", async ({ page }) => {
  await expect(page).toHaveTitle(/Simon van Lierde/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("industrial ecology");
});

// Check the complete page at narrow and wide viewport sizes.
for (const width of [320, 390, 900, 1200]) {
  test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/cv/", "/archive/", "/no-such-page/"]) {
      await page.goto(path);
      const [scrollWidth, clientWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scrollWidth, `${path} at ${width}px`).toBeLessThanOrEqual(clientWidth);
    }
  });
}

test("the contact section links to the published profiles", async ({ page }) => {
  await page.goto("/contact/");
  const footer = page.locator("#contact");
  const expected: Record<string, string> = {
    GitHub: cv.basics.links.github,
    LinkedIn: cv.basics.links.linkedin,
    ORCID: cv.basics.links.orcid,
    "Leiden profile": cv.basics.links.leiden,
  };
  for (const [name, href] of Object.entries(expected)) {
    await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
});

test("skip link is the first tab stop and lands before the h1", async ({ page }) => {
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveAttribute("href", "#main");
  // The page heading belongs to the skip target.
  await expect(page.locator("#main").getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("the homepage table twin links every project on the map", async ({ page }) => {
  await page.locator("#twin summary").first().click();
  await page.locator("#twin").getByRole("link", { name: "jsonvet", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/jsonvet\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("jsonvet");
});

const showcase = ["Brightway", "Activity Browser", "premise", "pymrio", "lca_algebraic", "flodym"];
const upstreamAnchor = (name: string) => `upstream-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

test("upstream contributions remain available in the archive", async ({ page }) => {
  await page.goto("/archive/");
  for (const name of showcase) await expect(page.locator(`#${upstreamAnchor(name)} h3`)).toHaveText(name);
});

test("shared map URLs open the selected project directly", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#p=sourceledger");
  await expect(page.locator("#dockbody h2")).toHaveText("sourceledger");
  await page.getByRole("link", { name: "Read the story" }).click();
  await expect(page).toHaveURL(/\/projects\/sourceledger\/$/);
});

test("the archive retains software metadata and the thesis dataset in structured data", async ({ page }) => {
  await page.goto("/archive/");
  const graph = await page
    .locator('script[type="application/ld+json"]')
    .evaluate((el) => JSON.parse(el.textContent ?? "{}")["@graph"]);
  const code = graph.find((node: Record<string, unknown>) => node.name === "sourceledger");
  // The weekly refresh rewrites citesync's node, so expect what it holds now.
  const { version, identifier } = JSON.parse(readFileSync("public/citations/sourceledger/citation.jsonld", "utf8"));
  // Only the fields the file holds: toMatchObject passes an undefined expectation on any value.
  expect(code).toMatchObject({
    "@type": "SoftwareSourceCode",
    ...(version ? { version } : {}),
    ...(identifier ? { identifier } : {}),
  });
  expect(graph.find((node: Record<string, unknown>) => node["@type"] === "Dataset")).toMatchObject({
    license: "https://spdx.org/licenses/CC-BY-4.0.html",
    url: "https://doi.org/10.5281/zenodo.8344580",
  });
});

// A leak in structured data has no visible symptom (see tests/cv.spec.ts): each project node's version,
// release date, DOI and licence must be in that project's metadata line on the same page, and each
// Dataset node's link and licence among that project's links.
const projectIds = readdirSync("src/content/projects").map((file) => file.replace(/\.md$/, ""));
for (const path of ["/archive/", ...projectIds.map((id) => `/projects/${id}/`)]) {
  test(`every project fact in the structured data on ${path} is shown there`, async ({ page }) => {
    await page.goto(path);
    const graph: Record<string, unknown>[] = await page
      .locator('script[type="application/ld+json"]')
      .evaluate((el) => JSON.parse(el.textContent ?? "{}")["@graph"]);
    const projects = graph.filter((node) => String(node["@id"]).includes("/#project-"));
    // A project page carries its own node, under the @id that / and /archive/ use for it.
    if (path !== "/archive/")
      expect(projects.map((node) => node["@id"])).toEqual([
        `https://simonvanlierde.com/#project-${path.split("/")[2]}`,
      ]);
    for (const node of projects) {
      const id = String(node["@id"]).split("#project-")[1];
      const line = page.locator(`:is(#item-${id}, [data-project-story="${id}"]) .project-metadata`);
      if (node.version) await expect(line).toContainText(`v${node.version}`);
      if (node.datePublished) await expect(line.locator(`time[datetime="${node.datePublished}"]`)).toHaveCount(1);
      for (const href of [node.identifier ?? [], node.license ?? []].flat() as string[])
        await expect(line.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
    for (const node of graph.filter((node) => String(node["@id"]).includes("/#dataset-"))) {
      const id = String(node["@id"]).split("#dataset-")[1];
      const links = page.locator(`:is(#item-${id}, [data-project-story="${id}"])`);
      expect(node.license).toBeTruthy();
      for (const href of [node.url, node.license] as string[])
        await expect(links.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
  });
}

// So the checks above cannot pass by having nothing to check.
test("the archive and credit-matrix's page carry a dated project node", async ({ page }) => {
  const graphOn = async (path: string): Promise<Record<string, unknown>[]> => {
    await page.goto(path);
    return JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}")["@graph"];
  };
  expect((await graphOn("/archive/")).some((node) => node.datePublished)).toBe(true);
  // The weekly refresh rewrites citesync's node; without a release date there is nothing to look for.
  const file = "public/citations/credit-matrix/citation.jsonld";
  const date = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).datePublished : undefined;
  if (!date) return;
  const graph = await graphOn("/projects/credit-matrix/");
  const node = graph.find((n) => n["@id"] === "https://simonvanlierde.com/#project-credit-matrix");
  expect(node?.datePublished).toBe(date);
});

test("upstream archive destinations stay below the sticky navigation", async ({ page }) => {
  await page.goto("/archive/#upstream-lca-algebraic");
  const heading = page.locator("#upstream-lca-algebraic h3");
  await expect(heading).toBeInViewport();
  const top = (await heading.boundingBox())?.y ?? 0;
  const nav = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
  expect(top).toBeGreaterThanOrEqual((nav?.y ?? 0) + (nav?.height ?? 0));
});

test("a project page shows the card's Markdown body as its story, and no story section without one", async ({
  page,
}) => {
  for (const file of readdirSync("src/content/projects")) {
    const body = readFileSync(`src/content/projects/${file}`, "utf8").split(/^---$/m).slice(2).join("---").trim();
    await page.goto(`/projects/${file.replace(/\.md$/, "")}/`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 2, name: "The longer story", exact: true })).toHaveCount(
      body ? 1 : 0,
    );
    // The opening words, up to any inline code or quote: backticks drop and quotes curl when rendered.
    const opening = body ? [expect.stringContaining(body.split(/[`'"]/)[0].slice(0, 40))] : [];
    expect(await main.locator(".story-body").allTextContents()).toEqual(opening);
  }
});

test("a project page sets the description and the story on one measure", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/projects/jsonvet/");
    const description = await page.locator(".story-description").boundingBox();
    const story = await page.locator(".story-body").boundingBox();
    expect(story?.width).toBeCloseTo(description?.width ?? 0, 0);
  }
});

test("project titles open websites and keep source links, with repositories as the fallback", async ({ page }) => {
  for (const [id, website] of [
    ["jsonvet", "https://simonvanlierde.com/jsonvet/"],
    ["codemeta-drift", "https://simonvanlierde.com/codemeta-drift/"],
    ["brightway-benchmarks", "https://simonvanlierde.com/brightway-benchmarks/"],
    ["bikespot", "https://bikespot.duinlab.nl"],
    ["io-notebook", "https://simonvanlierde.com/io-notebook/"],
  ]) {
    await page.goto(`/projects/${id}/`);
    const row = page.locator(`[data-project-story="${id}"]`);
    const title = await page.getByRole("heading", { level: 1 }).textContent();
    await expect(row.getByRole("link", { name: `Open ${title}`, exact: true })).toHaveAttribute("href", website);
    await expect(row.getByRole("link", { name: "Source", exact: true })).toHaveAttribute(
      "href",
      `https://github.com/simonvanlierde/${id}`,
    );
  }
  await page.goto("/archive/");
  await expect(
    page.locator("#item-project-templates").getByRole("link", { name: "project-templates", exact: true }),
  ).toHaveAttribute("href", "/projects/project-templates/");
});

test.describe("disassembly chart", () => {
  // Astro drops `ssr` once the chart has hydrated.
  test.beforeEach(async ({ page }) => {
    await page.goto("/projects/r9lab/");
    await page.locator(".r9lab__chart astro-island").scrollIntoViewIfNeeded();
    await expect(page.locator(".r9lab__chart astro-island[ssr]")).toHaveCount(0);
  });

  test("the monthly data table mirrors the plotted series", async ({ page }) => {
    await page.getByText("Monthly data", { exact: true }).click();
    const rows = page.locator("table tbody tr");
    const columns = page.locator("rect.chart__hit");
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThan(0);
    await expect(columns).toHaveCount(rowCount);

    const caption = page.locator("table caption");
    await expect(caption).toHaveText(/Products/i);

    const parts = page.getByRole("button", { name: "Components" });
    await parts.click();
    await expect(caption).toHaveText(/Components/i);
  });

  test("chart measure toggle updates pressed state and the accessible summary", async ({ page }) => {
    const chart = page.locator('svg[role="img"]');
    await expect(chart).toHaveAttribute("aria-label", /products/i);

    const parts = page.getByRole("button", { name: "Components" });
    await parts.click();
    await expect(parts).toHaveAttribute("aria-pressed", "true");

    await expect(chart).toHaveAttribute("aria-label", /components/i);
    await expect(page.getByRole("button", { name: "Products" })).toHaveAttribute("aria-pressed", "false");

    // Without the live region, a screen reader hears nothing when the measure switches.
    await expect(page.locator("[aria-live=polite]")).toHaveText(/^Components: /);
  });

  test("arrow keys walk the tooltip, which never blocks the pointer", async ({ page }) => {
    // Keyboard users can inspect the plot or open its data table.
    const chart = page.locator('svg[role="img"]');
    await chart.focus();
    const tip = page.locator(".chart__tip-title");
    const first = await tip.textContent();
    expect(first).toBeTruthy();

    await page.keyboard.press("ArrowRight");
    await expect(tip).not.toHaveText(first ?? "");
    await page.keyboard.press("Home");
    await expect(tip).toHaveText(first ?? "");

    // The tooltip covers the hit rects; without pointer-events:none it swallows hovers.
    const labels = await page.locator("table tbody tr th").allTextContents();
    const hits = page.locator("rect.chart__hit");
    const last = (await hits.count()) - 1;
    await hits.nth(last).hover();
    await expect(tip).toHaveText(labels[last]);
  });

  test("a key pressed with a modifier stays the browser's", async ({ page }) => {
    // Alt+Left goes back a page; the chart took it and moved the tooltip instead.
    const chart = page.locator('svg[role="img"]');
    await chart.focus();
    await page.keyboard.press("ArrowRight");
    const tip = page.locator(".chart__tip-title");
    const second = await tip.textContent();
    await chart.evaluate((svg) => {
      // Record whether the chart took the key, then stop Chromium from acting on it.
      svg.parentElement?.addEventListener("keydown", (e) => {
        svg.setAttribute("data-taken", String(e.defaultPrevented));
        e.preventDefault();
      });
    });
    for (const key of ["Alt+ArrowLeft", "Control+Home", "Meta+ArrowLeft", "Shift+End"]) {
      await page.keyboard.press(key);
      await expect(chart, key).toHaveAttribute("data-taken", "false");
      await expect(tip, key).toHaveText(second ?? "");
    }
  });

  test("month labels never overlap on a phone, and the latest keeps its label", async ({ page }) => {
    // Overlapping labels read as one word.
    await page.setViewportSize({ width: 390, height: 844 });
    const boxes = await page.locator("text.chart__xlabel").evaluateAll((els) =>
      els
        .filter((el) => getComputedStyle(el).display !== "none")
        .map((el) => el.getBoundingClientRect())
        .map((r) => ({ left: r.left, right: r.right })),
    );
    expect(boxes.length).toBeGreaterThan(1);
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].left, `label ${i} overlaps label ${i - 1}`).toBeGreaterThanOrEqual(boxes[i - 1].right);
    }
    await expect(page.locator("text.chart__xlabel").last()).toBeVisible();
  });

  test("secondary chart measures use progressive disclosure", async ({ page }) => {
    // The button relabels itself, so locate it by element, not by name.
    const more = page.locator("button.chart__more");
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(more).toHaveAccessibleName("Show more measures");
    await expect(page.getByRole("button", { name: "Mass" })).toBeHidden();

    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(more).toHaveAccessibleName("Show fewer measures");
    const images = page.getByRole("button", { name: "Mass" });
    await expect(images).toBeVisible();
    await images.click();
    await expect(images).toHaveAttribute("aria-pressed", "true");

    await more.click();
    await expect(page.getByRole("button", { name: /Mass selected\. Show more measures/ })).toBeVisible();
  });
});

// Digit-bearing names the regions contain, not counts. Drop an entry once the
// name leaves the page.
const names = [
  "Svelte 5",
  "JSON5",
  "check-json5",
  "JATS4R",
  "AI4IE",
  "SHA-256",
  "R9lab",
  "version 2.0",
  "version 3.0.0",
  "bw2calc 3.0.0",
  "CPC 2.1",
  "CO2e",
  // A Dutch tax category, not a figure.
  "Box 3",
  "3.1.0",
  "Version 0.2.0",
  "Apple M1",
  "Six Second Scribbles",
  "Sterkens et al., 2023",
  // The sentence lists the three itself.
  "written three times: in bash, Python and Rust",
  "All three",
  "do those three",
];

const WORD_VALUES: Record<string, number> = {
  ...{ two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 },
  ...{ eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17 },
  ...{ eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60 },
  ...{ seventy: 70, eighty: 80, ninety: 90, dozen: 12, hundred: 100, hundreds: 100, thousand: 1000 },
  ...{ thousands: 1000, million: 1e6, half: 0.5, twice: 2, double: 2, thrice: 3, "one and a half": 1.5 },
};

// Number words count as numbers too. "one" is left out on purpose: every use is idiom.
const NUMBER_WORD = `(?:one and a half|${Object.keys(WORD_VALUES)
  .filter((word) => word !== "one and a half")
  .join("|")})`;
const NUMBER = new RegExp(`\\d[\\d,.]*%?|\\b${NUMBER_WORD}\\b`, "gi");

// Projects whose Markdown body (the story) is written.
const storyIds = projectIds.filter(
  (id) => readFileSync(`src/content/projects/${id}.md`, "utf8").split(/^---$/m).slice(2).join("---").trim() !== "",
);

// A region's text without dates, quoted code and the names above.
const plainText = (locator: Locator) =>
  locator
    .evaluateAll((els) =>
      els.map((el) => {
        const copy = el.cloneNode(true) as Element;
        for (const n of copy.querySelectorAll("time[datetime], code")) n.remove();
        return copy.textContent ?? "";
      }),
    )
    .then((texts) => names.reduce((text, name) => text.replaceAll(name, ""), texts.join("\n")));

/** A number as written, with its value and its decimals, so 2.61 counts as a repeat of 2.6 and 3.7 of 3.69. */
function numberOf(match: string) {
  // A number that ends a sentence or a list item keeps its full stop or comma in the match.
  const text = match.replace(/[.,]$/, "");
  const word = WORD_VALUES[text.toLowerCase()];
  if (word !== undefined) return { text, value: word, decimals: 0 };
  const digits = text.replace(/[,%]/g, "");
  return { text, value: Number(digits), decimals: digits.split(".")[1]?.length ?? 0 };
}

// Equal once the finer of the two is rounded to the coarser one's decimals.
const sameNumber = (a: ReturnType<typeof numberOf>, b: ReturnType<typeof numberOf>) =>
  a.decimals >= b.decimals
    ? Number(a.value.toFixed(b.decimals)) === b.value
    : Number(b.value.toFixed(a.decimals)) === a.value;

// Story numbers that equal a number above but state another fact.
const distinctFacts: Record<string, string[]> = {
  // The median's window of six cycles, beside the description's six cycles of history.
  tide: ["six"],
  // SuperLU's time for one score, which rounds to the description's first-report slowdown of 5.
  "brightway-benchmarks": ["4.98"],
};

test("a project page gives each number once: the story repeats none from its description or totals", async ({
  page,
}) => {
  const repeats: Record<string, string[]> = {};
  for (const id of storyIds) {
    await page.goto(`/projects/${id}/`);
    const story = page.locator(".story-body");
    await expect(story).toBeVisible();
    const region = page.locator(`[data-project-story="${id}"]`);
    // R9lab's page has totals where the others have the description; without either the check is empty.
    await expect(region.locator(".story-description, .story-totals"), id).toHaveCount(1);
    // The description, and any figure outside the story such as R9lab's totals.
    const aboveText = [
      await plainText(region.locator(".story-description")),
      ...(await region
        .locator("[data-source]")
        .evaluateAll((els) => els.filter((el) => !el.closest(".story-body")).map((el) => el.textContent ?? ""))),
    ].join("\n");
    const above = (aboveText.match(NUMBER) ?? []).map(numberOf);
    const card = parse(readFileSync(`src/content/projects/${id}.md`, "utf8").split(/^---$/m)[1]);
    // A card with description figures must show at least one number above its story.
    expect(above.length, id).toBeGreaterThanOrEqual(Math.min(1, Object.keys(card.figures ?? {}).length));
    repeats[id] = ((await plainText(story)).match(NUMBER) ?? [])
      .map(numberOf)
      .filter((n) => !distinctFacts[id]?.includes(n.text))
      .filter((n) => above.some((a) => sameNumber(n, a)))
      .map((n) => n.text);
  }
  expect(Object.fromEntries(Object.entries(repeats).filter(([, found]) => found.length))).toEqual({});
});

const numberRegions: Record<string, string[]> = {
  "/projects/jsonvet/": [".story-description", ".story-body"],
  ...Object.fromEntries(storyIds.filter((id) => id !== "jsonvet").map((id) => [`/projects/${id}/`, [".story-body"]])),
  "/archive/": [".bom-row__desc"],
};

for (const [route, selectors] of Object.entries(numberRegions)) {
  test(`every number in notes, project descriptions and stories on ${route} has a source and a date`, async ({
    page,
  }) => {
    await page.goto(route);
    for (const sel of selectors) {
      if (route === "/archive/") await page.locator(".index-details > summary").first().click();
      await expect(page.locator(sel).first()).toBeVisible();
    }
    const regions = page.locator(selectors.join(", "));
    await expect(page.locator(".notes__list [data-source]")).toHaveCount(0);

    for (const figure of await regions.locator("[data-source]").all()) {
      await expect(figure).toHaveText(new RegExp(`^\\s*(?:\\d[\\d.,\\s]*%?|${NUMBER_WORD})\\s*$`, "i"));
      await expect(figure).toHaveAttribute("data-source", /^https:\/\/\S+$/);
      await expect(figure).toHaveAttribute("data-as-of", /^\d{4}-\d{2}-\d{2}$/);
    }

    // Text left once the sourced figures and the dates are taken out.
    const rest = (
      await regions.evaluateAll((els) =>
        els.map((el) => {
          const copy = el.cloneNode(true) as Element;
          // Quoted code such as `{a:1,a:2}` is not a figure.
          for (const n of copy.querySelectorAll("[data-source], time[datetime], code")) n.remove();
          return copy.textContent ?? "";
        }),
      )
    ).join("\n");

    // A story figure's source cannot move under it: a commit, a pull request, an issue or a tag.
    const storySources = await regions
      .locator("[data-source]")
      .evaluateAll((els) => els.filter((el) => el.closest(".story-body")).map((el) => el.getAttribute("data-source")));
    expect(storySources.filter((source) => !pinnedSource.test(source ?? ""))).toEqual([]);

    const bare = names.reduce((text, name) => text.replaceAll(name, ""), rest);
    expect(bare.match(NUMBER) ?? []).toEqual([]);
  });
}

test("archive route, nav and cross references reach real project rows", async ({ page, request }) => {
  expect((await request.get("/archive/")).status()).toBe(200);
  await page.goto("/archive/");
  await expect(
    page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Index", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://simonvanlierde.com/archive/");
  for (const path of ["/", "/archive/"]) {
    await page.goto(path);
    const links = await page.locator("a.ref").evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? ""));
    for (const href of new Set(links)) {
      const url = new URL(href, page.url());
      await page.goto(url.pathname);
      await expect(url.hash ? page.locator(url.hash) : page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  }
});

test("featured projects show cached release metadata with named links", async ({ page }) => {
  for (const id of ["jsonvet", "credit-matrix", "ramascene-explorer"]) {
    await page.goto(`/projects/${id}/`);
    const row = page.locator(`[data-project-story="${id}"]`);
    await expect(row.locator(".project-metadata")).toBeVisible();
    await expect(row.getByRole("link", { name: `DOI for ${id}`, exact: true })).toHaveAttribute(
      "href",
      /^https:\/\/doi.org\//,
    );
  }
});

for (const width of [320, 390]) {
  test(`archive navigation and upstream anchors stay clear at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const theme of ["dark", "light"]) {
      await page.evaluate((value) => {
        document.documentElement.dataset.theme = value;
      }, theme);
      await page.goto("/archive/");
      await expect(page).toHaveURL(/\/archive\/$/);
      await page.goto("/");
    }
    await page.goto("/archive/#upstream-brightway");
    await expect(page).toHaveURL(/\/archive\/#upstream-brightway$/);
    await expect
      .poll(() =>
        page
          .locator("#upstream-brightway h3")
          .evaluate(
            (el) =>
              el.getBoundingClientRect().top -
              (document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0),
          ),
      )
      .toBeGreaterThanOrEqual(0);
  });
}

// A broken social card has no visible symptom on the page itself.
for (const path of ["/", "/cv/", "/archive/", "/notes/", "/notes/hub-and-spoke-observability/", "/privacy/"]) {
  test(`${path} names a social card that is served as a 1200x630 PNG`, async ({ page, request }) => {
    await page.goto(path);
    const og = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(og).toMatch(/^https:\/\/simonvanlierde\.com\//);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    const res = await request.get(new URL(og ?? "").pathname);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    const body = await res.body();
    // PNG width and height sit at bytes 16-23 of the IHDR chunk.
    expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([1200, 630]);
  });
}

test("every featured card's close-up loads", async ({ page }) => {
  await page.goto("/projects/jsonvet/");
  const shots = page.locator(".story-preview img");
  expect(await shots.count()).toBeGreaterThan(0);
  for (const img of await shots.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
  }
});

// Every page file with a fixed address, except the 404 page and redirects.
const staticRoutes = globSync("src/pages/**/*.astro")
  .filter((file) => !/\[|404\.astro$/.test(file) && !readFileSync(file, "utf8").includes('http-equiv="refresh"'))
  .map((file) =>
    file
      .replace(/^src\/pages\//, "/")
      .replace(/(index)?\.astro$/, "/")
      .replace("//", "/"),
  );

test("the sitemap lists every static page", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(staticRoutes).toContain("/");
  for (const route of staticRoutes) expect(xml).toContain(`<loc>https://simonvanlierde.com${route}</loc>`);
});

// The project sites other repos publish under this domain come from the cards' demo links,
// so a card that moves its demo off the domain drops out, and this list says which must stay.
test("the sitemap lists every project site under this domain", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>https:\/\/simonvanlierde\.com\/([a-z0-9-]+)\/<\/loc>/g)].map((m) => m[1]);
  expect(locs.filter((l) => !staticRoutes.includes(`/${l}/`)).sort()).toEqual([
    "brightway-benchmarks",
    "citesync",
    "codemeta-drift",
    "cv-ie-taxonomy",
    "io-notebook",
    "jsonvet",
    "msc-thesis-ie",
    "ramascene-explorer",
    "sourceledger",
    "vuurtoren",
  ]);
});

test("published project fragments open the project page", async ({ page }) => {
  for (const [from, to] of [
    ["/archive/#project-brightway-benchmarks", "/projects/brightway-benchmarks/"],
    ["/#project-brightway-benchmarks", "/projects/brightway-benchmarks/"],
    ["/#relab", "/projects/r9lab/"],
  ]) {
    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`${to}$`));
  }
});
