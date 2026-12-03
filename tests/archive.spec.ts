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
  expect(await table.locator("tbody tr").evaluateAll((rows) => rows.map((row) => row.id).sort())).toEqual(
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
  await expect(records.getByRole("cell")).toHaveCount(3);
  await expect(records).toContainText("Published by");
  await expect(records.getByRole("link", { name: "R9lab", exact: true })).toHaveAttribute("href", "/projects/r9lab/");
  await page.goto("/archive/#project-citesync");
  await expect(page.locator("#project-citesync")).toHaveAttribute("href", "/projects/citesync/");
  await page.close();
});

test("filtering and sorting the index are shareable and work at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/archive/?type=library&sort=name");
  const rows = page.locator(".index-table tbody tr:visible");
  const names = await rows.evaluateAll((els) => els.map((row) => (row as HTMLElement).dataset.name ?? ""));
  expect(names.length).toBeGreaterThan(1);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  await expect(page.getByLabel("Item type")).toHaveValue("library");
  await page.getByRole("combobox", { name: "Research stage", exact: true }).selectOption("model-and-assess");
  await page.getByRole("searchbox", { name: "Search" }).fill("matrix_utils");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute("id", "item-brightway-lca--matrix_utils");
  await expect(page.getByRole("status")).toContainText("1 of ");
  await page.reload();
  await expect(rows).toHaveCount(1);

  await page.getByRole("searchbox", { name: "Search" }).fill("not a real project");
  await expect(page.getByText("No items match. Try a different name or clear the filters.")).toBeVisible();
  await expect(rows).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("an index connection can reach a row excluded by the current filters", async ({ page }) => {
  await page.goto("/archive/?type=project&q=brightway-benchmarks");
  const row = page.locator("#item-brightway-benchmarks");
  await row.getByRole("link", { name: "Brightway (bw2calc)", exact: true }).first().click();
  await expect(page).toHaveURL(/\/archive\/#item-brightway-lca--brightway2-calc$/);
  await expect(page.locator("#item-brightway-lca--brightway2-calc")).toBeVisible();
  await expect(page.getByLabel("Item type")).toHaveValue("");
});
