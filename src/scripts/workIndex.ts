export interface WorkFilters {
  q: string;
  type: string;
  stage: string;
  sort: string;
}

export const initialFilters: WorkFilters = { q: "", type: "", stage: "", sort: "" };
const keys = ["q", "type", "stage", "sort"] as const;

export function connectIndex(onChange: (filters: WorkFilters) => void) {
  const table = document.querySelector<HTMLTableElement>(".index-table");
  const alpha = table?.querySelector<HTMLTableSectionElement>("[data-index-alpha]");
  const results = document.querySelector<HTMLElement>(".index-count");
  const empty = document.querySelector<HTMLElement>(".index-empty");
  if (!table || !alpha || !results || !empty) throw new Error("Missing work index markup");

  const groups = Array.from(table.querySelectorAll<HTMLTableSectionElement>("[data-index-group]"), (group) => ({
    group,
    rows: Array.from(group.querySelectorAll<HTMLTableRowElement>("[data-name]")),
  }));
  const rows = groups.flatMap((group) => group.rows);
  const alphabetic = [...rows].sort((a, b) => (a.dataset.name ?? "").localeCompare(b.dataset.name ?? "", "en"));
  const types = new Set(rows.map((row) => row.dataset.type));
  const stages = new Set(rows.map((row) => row.dataset.stage));
  let byName = false;

  function readUrl(): WorkFilters {
    const params = new URLSearchParams(location.search);
    const type = params.get("type") ?? "";
    const stage = params.get("stage") ?? "";
    return {
      q: params.get("q") ?? "",
      type: types.has(type) ? type : "",
      stage: stages.has(stage) ? stage : "",
      sort: params.get("sort") === "name" ? "name" : "",
    };
  }

  function writeUrl(filters: WorkFilters, keepHash = false) {
    const url = new URL(location.href);
    for (const key of keys) {
      const value = filters[key].trim();
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (!keepHash) url.hash = "";
    history.replaceState(history.state, "", url);
  }

  const showRows = (filters: WorkFilters) => {
    const terms = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const sortByName = filters.sort === "name";
    if (sortByName !== byName) {
      if (sortByName) alpha.append(...alphabetic);
      else for (const group of groups) group.group.append(...group.rows);
      byName = sortByName;
    }

    let count = 0;
    for (const row of rows) {
      const inStage =
        !filters.stage ||
        row.dataset.stage === filters.stage ||
        (filters.stage === "outside" && row.dataset.stage === "personal");
      row.hidden =
        !inStage ||
        (!!filters.type && row.dataset.type !== filters.type) ||
        !terms.every((term) => row.dataset.search?.includes(term));
      if (!row.hidden) count++;
    }
    for (const entry of groups) entry.group.hidden = byName || !entry.rows.some((row) => !row.hidden);
    alpha.hidden = !byName || count === 0;
    results.textContent = count === rows.length ? `${count} items` : `${count} of ${rows.length} items`;
    empty.hidden = count !== 0;
  };

  const revealAnchor = () => {
    const target = document.getElementById(location.hash.slice(1));
    const row = target?.closest<HTMLTableRowElement>("tr[data-name]");
    if (!target || !row || !table.contains(row) || !row.hidden) return;
    showRows(initialFilters);
    onChange({ ...initialFilters });
    writeUrl(initialFilters, true);
    target.scrollIntoView();
  };

  function restore() {
    const filters = readUrl();
    showRows(filters);
    onChange(filters);
    revealAnchor();
  }

  restore();
  addEventListener("hashchange", revealAnchor);
  addEventListener("popstate", restore);
  return {
    apply(filters: WorkFilters) {
      showRows(filters);
      writeUrl(filters);
    },
    destroy() {
      removeEventListener("hashchange", revealAnchor);
      removeEventListener("popstate", restore);
    },
  };
}
