(() => {
  // GitHub Pages serves the same static 404 for every missing path.
  let path;
  try {
    path = decodeURI(location.pathname);
  } catch {
    return;
  }
  const slug = path.match(/^\/(?:projects\/|archive\/(?=project-))?([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/i)?.[1];
  if (!slug) return;

  const main = document.querySelector("main[data-projects]");
  const titles = new Map(JSON.parse(main.dataset.projects));
  const key = slug.toLowerCase();
  // Try the exact slug first: project-templates is a real id, not an anchor prefix.
  const legacy = key.replace(/^project-/, "");
  // Published links used #relab before the rename to R9lab.
  const id = [key, legacy === "relab" ? "r9lab" : legacy].find((candidate) => titles.has(candidate));
  if (!id) return;

  const row = main.querySelector("[data-project-recovery]");
  row.querySelector("a").href = `/projects/${id}/`;
  row.querySelector(".recovery-label").textContent = titles.get(id);
  if (legacy === "relab") row.querySelector(".recovery-hint").textContent = "Formerly ReLab.";
  row.hidden = false;
})();
