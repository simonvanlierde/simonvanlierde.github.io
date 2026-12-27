import { expect, test } from "@playwright/test";

test("the work index lists the graph's projects, libraries and datasets without JavaScript", async ({
  browser,
  request,
}) => {
  const { nodes } = (await (await request.get("/data/work.json")).json()) as {
    nodes: { id: string; type: string }[];
  };
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await page.goto("/archive/");
  const table = page.getByRole("table", { name: "Projects, libraries and datasets" });
  await expect(table).toBeVisible();
  expect(await table.locator("tbody tr[data-name]").evaluateAll((rows) => rows.map((row) => row.id).sort())).toEqual(
    nodes
      .filter((node) => node.type !== "person")
      .map((node) => `item-${node.id.replace("/", "--")}`)
      .sort(),
  );
  await expect(table.getByRole("link", { name: "sensebank", exact: true }).first()).toHaveAttribute(
    "href",
    "/projects/sensebank/",
  );
  const records = table.locator("#item-r9lab-records");
  await expect(records.getByRole("cell")).toHaveCount(1);
  await expect(records).toContainText("Published by");
  await expect(records.getByRole("link", { name: "R9lab", exact: true })).toHaveAttribute("href", "/projects/r9lab/");
  await page.goto("/archive/#project-citesync");
  await expect(page.locator("#project-citesync")).toHaveAttribute("href", "/projects/citesync/");
  await expect(page.getByRole("heading", { name: "Collect data", exact: true })).toBeVisible();
  await expect(page.getByRole("searchbox")).toBeHidden();
  await page.close();
});

test("filtering and sorting the index are shareable and work at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/archive/?type=library&sort=name");
  const rows = page.locator(".index-table tbody tr[data-name]:visible");
  const filter = page.getByRole("button", { name: "Filters", exact: true });
  await expect(filter).toBeVisible();
  const names = await rows.evaluateAll((els) => els.map((row) => (row as HTMLElement).dataset.name ?? ""));
  expect(names.length).toBeGreaterThan(1);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  await filter.click();
  const sheet = page.getByRole("dialog", { name: "Filter work" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("combobox", { name: "Item type", exact: true })).toHaveValue("library");
  await sheet.getByRole("combobox", { name: "Research stage", exact: true }).selectOption("model-and-assess");
  await sheet.getByRole("button", { name: "Done" }).click();
  await expect(sheet).toBeHidden();
  await expect(filter).toBeFocused();
  await page.getByRole("searchbox", { name: "Search work" }).fill("matrix_utils");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute("id", "item-brightway-lca--matrix_utils");
  await expect(page.getByRole("status")).toContainText("1 of ");
  await page.reload();
  await expect(rows).toHaveCount(1);

  await page.getByRole("searchbox", { name: "Search work" }).fill("not a real project");
  await expect(page.getByRole("heading", { name: "No matching work" })).toBeVisible();
  await expect(rows).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByRole("heading", { name: "Collect data", exact: true })).toBeVisible();
});

// The phone layout changes display, and some browsers then drop the table semantics. Chromium keeps
// them, so getByRole would pass without the attributes; check the attributes themselves.
test("the work index states its table roles", async ({ page }) => {
  await page.goto("/archive/");
  const roles = {
    table: "table",
    "thead, tbody": "rowgroup",
    tr: "row",
    "thead th": "columnheader",
    "tbody th": "rowheader",
    td: "cell",
  };
  for (const [selector, role] of Object.entries(roles)) {
    const found = await page
      .locator("table.index-table")
      .evaluateAll(
        (tables, sel) =>
          tables.flatMap((t) =>
            (sel === "table" ? [t] : [...t.querySelectorAll(sel)]).map((el) => el.getAttribute("role")),
          ),
        selector,
      );
    expect(found.length, selector).toBeGreaterThan(0);
    expect([...new Set(found)], selector).toEqual([role]);
  }
});

test("an index connection can reach a row excluded by the current filters", async ({ page }) => {
  await page.goto("/archive/?type=project&q=brightway-benchmarks");
  const row = page.locator("#item-brightway-benchmarks");
  await row.getByRole("link", { name: "Brightway (bw2calc)", exact: true }).first().click();
  await expect(page).toHaveURL(/\/archive\/#item-brightway-lca--brightway2-calc$/);
  await expect(page.locator("#item-brightway-lca--brightway2-calc")).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "Search work" })).toHaveValue("");
  await page.goBack();
  await expect(page.getByRole("searchbox", { name: "Search work" })).toHaveValue("brightway-benchmarks");
});

test("the desktop filter opens by keyboard and Escape returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/archive/");
  const trigger = page.getByRole("button", { name: "Filters", exact: true });
  await trigger.focus();
  await trigger.press("Enter");
  const popover = page.getByRole("dialog", { name: "Filter work" });
  await expect(popover).toBeVisible();
  await expect(popover.getByRole("combobox", { name: "Item type", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("resizing an open filter closes the old panel and restores focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/archive/");
  const trigger = page.getByRole("button", { name: "Filters", exact: true });
  await trigger.click();
  const panel = page.getByRole("dialog", { name: "Filter work" });
  await expect(panel.getByRole("combobox", { name: "Item type", exact: true })).toBeFocused();
  await page.setViewportSize({ width: 900, height: 844 });
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});
