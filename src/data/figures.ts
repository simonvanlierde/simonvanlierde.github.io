import { type Figure, projectImpact, projectMetadata } from "./projectSchema.ts";
import { sourceRecord } from "./provenance.ts";

// Figures on the index sheet that are not project-card figures.

/** The public endpoint scripts/fetch-stats.mjs copies src/data/stats.json from. */
export const statsSource = sourceRecord("r9lab-totals")?.url ?? "https://api.r9lab.io/v1/stats/totals";

/** Not in the stats API: counted at the two pilot workshops, and kept by hand. */
export const participants: Figure = {
  value: "135",
  source: "https://docs.r9lab.io/project/",
  as_of: "2026-10-10",
};

const figureDates = (cards: { data: { figures?: Record<string, Figure> } }[]) =>
  cards.flatMap((p) => Object.values(p.data.figures ?? {}).map((f) => f.as_of));

const newest = (dates: (string | undefined)[]) => dates.filter(Boolean).sort().at(-1);

/**
 * The index sheet's date: the newest of the CV export, the R9lab counts and every figure on the
 * sheet, so the title block is never older than a number below it.
 */
export function indexDated(
  exported: string | undefined,
  statsAsOf: string,
  featured: { data: { figures?: Record<string, Figure> } }[],
): string | undefined {
  return newest([exported, statsAsOf, participants.as_of, ...figureDates(featured)]);
}

/**
 * The archive's date: the newest of the CV export, every figure and CO2e record on its cards,
 * and every "Retrieved" date under their citations.
 */
export function archiveDated(
  exported: string | undefined,
  archived: { data: { repo: string; figures?: Record<string, Figure> } }[],
): string | undefined {
  const retrieved = archived.map((p) => {
    const id = projectMetadata(p.data.repo)?.sourceId;
    return id ? sourceRecord(id)?.retrieved_at?.slice(0, 10) : undefined;
  });
  const impact = archived.flatMap((p) => projectImpact(p.data.repo).map(({ at }) => at.slice(0, 10)));
  return newest([exported, ...figureDates(archived), ...impact, ...retrieved]);
}
