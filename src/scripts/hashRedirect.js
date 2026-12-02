// Published #project-<id> and #relab links on / and /archive/ now live on project pages.
addEventListener("DOMContentLoaded", () => {
  const hash = location.hash.slice(1);
  if (!/^(project-.+|relab)$/.test(hash) || document.getElementById(hash)) return;
  if (location.pathname === "/" || location.pathname === "/archive/")
    location.replace(`/projects/${hash === "relab" ? "r9lab" : hash.slice(8)}/`);
});
