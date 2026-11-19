// A projected dataset for the layout tests only: 35 projects, 35 libraries with 100 merged PRs,
// 12 datasets and three themes, drawn from a fixed seed. It is not real and the site does not ship it.
import type { MapInput } from "../../src/data/systemModel.ts";

const STAGES = [
  "Collect data",
  "Describe and link",
  "Model and assess",
  "Analyse at scale",
  "Publish and reuse",
  "Shared infrastructure",
];
const KINDS = ["platform", "tool", "performance", "check-or-standard", "resource"];
const FAMILIES = ["Data access", "Metadata", "Modelling tools", "Brightway", "Visualisation", "Packaging and credits"];

export function stressInput(): MapInput {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const stages = STAGES.map((label, i) => ({ id: `stage-${i + 1}`, label, n: i + 1 }));
  const perStage = [6, 6, 7, 5, 6, 5];
  const projects: MapInput["projects"] = [];
  let n = 1;
  stages.forEach((s, si) => {
    for (let i = 0; i < perStage[si]; i++, n++)
      projects.push({
        id: `project-${n}`,
        name: `project-${n}`,
        stage: s.id,
        kind: KINDS[(n * 3 + si) % 5],
        line: "Placeholder project for layout testing.",
        url: "#",
        firstRelease: `202${5 + (n % 3)}-01-01`,
        language: ["python", "rust", "typescript"][n % 3],
      });
  });
  const libs: MapInput["libs"] = Array.from({ length: 35 }, (_, i) => ({
    id: `org/library-${i + 1}`,
    name: `library-${i + 1}`,
    family: FAMILIES[(i + 1) % 6],
    stage: stages[(i + 1) % 6].id,
    url: "#",
    prs: [],
  }));
  const checks: MapInput["checks"] = [];
  for (const p of projects)
    for (let j = Math.floor(rnd() * 4); j > 0; j--) {
      const l = libs[Math.floor(rnd() * libs.length)];
      if (!checks.some((c) => c.from === p.id && c.to === l.id)) checks.push({ from: p.id, to: l.id });
    }
  for (let k = 0, pr = 1; k < 100; k++, pr++) {
    const l = libs[k < 35 ? k : Math.floor(rnd() * rnd() * 35)];
    const via = rnd() < 0.15 ? projects[Math.floor(rnd() * projects.length)].id : undefined;
    const d = `202${6 + Math.floor(rnd() * 2)}-${String(1 + Math.floor(rnd() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rnd() * 27)).padStart(2, "0")}`;
    l.prs.push({ n: pr, t: `placeholder change ${pr}`, d, u: "#", ...(via ? { via } : {}) });
  }
  for (const l of libs) l.prs.sort((a, b) => a.d.localeCompare(b.d));
  const dsets: MapInput["dsets"] = Array.from({ length: 12 }, (_, i) => {
    const proj = projects[((i + 1) * 3) % projects.length];
    return {
      id: `dataset-${i + 1}`,
      name: `dataset-${String(i + 1).padStart(2, "0")}`,
      role: i >= 6 ? "pub" : "read",
      proj: proj.id,
      stage: proj.stage,
    };
  });
  const themes = [
    ["circular", "Circular data economy", [1, 7, 12, 17, 26, 31]],
    ["ml", "Open and reproducible ML", [9, 13, 18, 22, 30, 35]],
    ["third", "Placeholder theme", [3, 8, 15, 20, 28, 33]],
  ].map(([id, label, ix]) => ({
    id: id as string,
    label: label as string,
    projs: (ix as number[]).map((i) => `project-${i}`),
  }));
  return {
    asOf: "2026-11-19",
    stages,
    kinds: KINDS.map((id) => ({ id, label: id, short: id })),
    projects,
    libs,
    families: FAMILIES,
    dsets,
    checks,
    reads: [
      { from: "project-7", to: "project-6" },
      { from: "project-17", to: "project-13" },
    ],
    themes,
    personal: 9,
    outside: { prs: 0, libs: 0 },
  };
}
