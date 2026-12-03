const form = document.querySelector<HTMLFormElement>(".index-controls");
const tbody = document.querySelector<HTMLTableSectionElement>(".index-table tbody");
const results = document.querySelector<HTMLElement>(".index-count");
const empty = document.querySelector<HTMLElement>(".index-empty");

if (form && tbody && results && empty) {
  const rows = Array.from(tbody.rows);
  const alphabetic = [...rows].sort((a, b) => (a.dataset.name ?? "").localeCompare(b.dataset.name ?? "", "en"));
  const controls = Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select"));
  let sortedByName = false;

  function readUrl() {
    const params = new URLSearchParams(location.search);
    for (const control of controls) {
      const value = params.get(control.name) ?? "";
      control.value =
        control instanceof HTMLSelectElement && !Array.from(control.options).some((o) => o.value === value)
          ? ""
          : value;
    }
  }

  const showRows = (writeUrl: boolean) => {
    const state = new FormData(form);
    const query = String(state.get("q")).trim().toLowerCase();
    const type = state.get("type");
    const stage = state.get("stage");
    const byName = state.get("sort") === "name";
    let count = 0;
    for (const row of rows) {
      const visible =
        (!type || row.dataset.type === type) &&
        (!stage || row.dataset.stage === stage) &&
        (!query || row.dataset.name?.toLowerCase().includes(query));
      row.hidden = !visible;
      if (visible) count++;
    }
    if (byName !== sortedByName) {
      tbody.append(...(byName ? alphabetic : rows));
      sortedByName = byName;
    }
    results.textContent = count === rows.length ? `${count} items` : `${count} of ${rows.length} items`;
    empty.hidden = count !== 0;
    if (writeUrl) {
      const url = new URL(location.href);
      for (const control of controls) {
        const value = control.value.trim();
        if (value) url.searchParams.set(control.name, value);
        else url.searchParams.delete(control.name);
      }
      url.hash = "";
      history.replaceState(history.state, "", url);
    }
  };

  function revealAnchor() {
    const row = document.getElementById(location.hash.slice(1));
    if (!(row instanceof HTMLTableRowElement) || row.parentElement !== tbody || !row.hidden) return;
    form?.reset();
    showRows(false);
    const url = new URL(location.href);
    for (const control of controls) url.searchParams.delete(control.name);
    history.replaceState(history.state, "", url);
    row.scrollIntoView();
  }

  readUrl();
  showRows(false);
  revealAnchor();
  form.hidden = false;
  form.addEventListener("input", () => showRows(true));
  form.addEventListener("submit", (event) => event.preventDefault());
  addEventListener("hashchange", revealAnchor);
  addEventListener("popstate", () => {
    readUrl();
    showRows(false);
    revealAnchor();
  });
}
