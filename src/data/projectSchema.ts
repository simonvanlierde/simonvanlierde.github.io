// schema.org nodes for the project cards. Kept apart from schemaOrg.ts so the
// unit tests can import it: that file reads the CV export through a Vite-only
// `?raw` import.
import codemeta from "./codemeta.json" with { type: "json" };
import impact from "./impact.json" with { type: "json" };

export interface ProjectMetadata {
  name?: string;
  author?: { name?: string; givenName?: string; familyName?: string }[];
  datePublished?: string;
  version?: string;
  doi?: string;
  license?: string | string[];
  fetched_at: string;
  sourceId?: string;
  citation?: {
    apa: string;
    downloads: { apa: string; bibtex: string; cslJson: string; jsonld: string };
  };
}

export const projectMetadata = (repo: string): ProjectMetadata | undefined =>
  (codemeta as Record<string, ProjectMetadata>)[repo];

/** The fields of a run record (schema v0) the site reads; scripts/impact.mjs validates them. */
export interface RunRecord {
  schema_version: string;
  run: { kind: string; name: string; start_time: string; functional_unit?: string };
  measures: Record<
    string,
    {
      value: number;
      unit: string;
      method: { kind: string; tool: string; version: string; model?: string };
      uncertainty: { low?: number; high?: number };
    }
  >;
}

const gramsPerUnit: Record<string, number> = { "mg{CO2-eq}": 1e-3, "g{CO2-eq}": 1, "kg{CO2-eq}": 1e3 };
const twoDigits = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 2 });

/**
 * One line per run record that has a CO2e measure with a low and high bound, such as
 * "24–29 mg CO2e per page view, modelled (Sustainable Web Design v4)". A measure with
 * no range, or a range too narrow to show at two significant digits, gives no line,
 * so the site never shows a bare point value. A negative or infinite bound gives none either.
 * CO2e, not CO₂e: osifont has no subscript two.
 */
export function projectImpact(
  repo: string,
  records = (impact as Record<string, Record<string, RunRecord>>)[repo] ?? {},
) {
  return Object.values(records).flatMap(({ run, measures }) => {
    const found = Object.values(measures).find(
      (m) => m.unit in gramsPerUnit && m.uncertainty.low !== undefined && m.uncertainty.high !== undefined,
    );
    if (!found) return [];
    const grams = gramsPerUnit[found.unit];
    const [low, high] = [found.uncertainty.low ?? 0, found.uncertainty.high ?? 0].map((v) => v * grams);
    if (low < 0 || !Number.isFinite(high)) return [];
    // Scale on the rounded high, so 999.7 g reads "1 kg", not "1,000 g".
    const [scale, unit] = high >= 999.5 ? [1e3, "kg"] : high >= 0.9995 ? [1, "g"] : [1e-3, "mg"];
    const [lo, hi] = [low, high].map((v) => twoDigits.format(v / scale));
    if (lo === hi) return [];
    const { kind, tool, version, model } = found.method;
    const swd = model?.match(/^swd v(\d+)/i);
    const per = run.functional_unit?.trim().replace(/^(one|a|an)(\s+|$)/i, "") || run.kind.replaceAll("-", " ");
    return [
      {
        text: `${lo}–${hi} ${unit} CO2e per ${per}, ${kind} (${swd ? `Sustainable Web Design v${swd[1]}` : `${tool} ${version}`})`,
        at: new Date(run.start_time).toISOString(),
        atLabel: new Date(run.start_time).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }),
      },
    ];
  });
}

export const site = "https://simonvanlierde.com";
export const personId = `${site}/#person`;

export interface ProjectCard {
  id: string;
  data: {
    title: string;
    description: string;
    repo: string;
    demo?: string;
    tags: string[];
    links: { label: string; url: string; license?: string }[];
    figures?: Record<string, Figure>;
  };
}

/** A number on the page, with where it comes from and the date it holds for. */
export interface Figure {
  value: string;
  source: string;
  as_of: string;
}

/**
 * Splits a card description on its `{key}` placeholders, each replaced by the
 * figure of that name. Throws on a placeholder with no figure, or a figure no
 * placeholder uses, or a stray brace, so a typo fails the build instead of
 * shipping "{rooms}".
 */
export function figureParts(text: string, figures: Record<string, Figure> = {}): (string | Figure)[] {
  const used = new Set<string>();
  const parts = text.split(/\{(\w+)\}/).map((part, i) => {
    if (i % 2 === 0) {
      if (/[{}]/.test(part)) throw new Error(`stray brace in "${part}"`);
      return part;
    }
    const figure = Object.hasOwn(figures, part) ? figures[part] : undefined;
    if (!figure) throw new Error(`"{${part}}" has no entry in figures`);
    used.add(part);
    return figure;
  });
  const unused = Object.keys(figures).filter((key) => !used.has(key));
  if (unused.length) throw new Error(`figures not used in the description: ${unused.join(", ")}`);
  return parts.filter((part) => part !== "");
}

/** The description as plain text, figures filled in. */
export const figureText = (text: string, figures?: Record<string, Figure>) =>
  figureParts(text, figures)
    .map((part) => (typeof part === "string" ? part : part.value))
    .join("");

export interface CardLink {
  id: string;
  title: string;
  /** In-page anchor, when the row is not a generated `#project-<id>` card. */
  href?: string;
}

/**
 * Each card's `uses` cards and, the other way round, the cards that use
 * it ("used by"). Throws on a `uses` id that is not a card, so a typo
 * fails the build instead of shipping a dead anchor.
 */
export function relatedCards(cards: { id: string; data: { title: string; uses: string[] } }[]) {
  const byId = new Map(cards.map((c) => [c.id, { id: c.id, title: c.data.title }]));
  const related = new Map(cards.map((c) => [c.id, { uses: [] as CardLink[], usedBy: [] as CardLink[] }]));
  for (const card of cards) {
    for (const id of card.data.uses) {
      const target = byId.get(id);
      if (!target) throw new Error(`${card.id}: uses "${id}" is not a project card`);
      if (id === card.id) throw new Error(`${card.id}: a card cannot use itself`);
      if (card.data.uses.indexOf(id) !== card.data.uses.lastIndexOf(id)) {
        throw new Error(`${card.id}: uses "${id}" twice`);
      }
      related.get(card.id)?.uses.push(target);
      related.get(id)?.usedBy.push({ id: card.id, title: card.data.title });
    }
  }
  return related;
}

/**
 * A card is a dataset when one of its links is labelled "dataset". The card
 * frontmatter has no other signal: `kind` is free text, and a Zenodo "record"
 * can hold software.
 */
const datasetLink = (card: ProjectCard) => card.data.links.find((l) => /dataset/i.test(l.label));

/** Card tags that name a programming language, lower-cased. */
const languages = new Set(["python", "rust", "typescript", "javascript", "go", "bash", "shell", "sql"]);

/**
 * One SoftwareSourceCode node per card (name, description and codeRepository
 * are its core properties on schema.org), plus a Dataset node for dataset cards
 * (Google's Dataset rich result requires name and description, and Search
 * Console flags one without a license). Throws on a dataset link with no
 * license, so the build fails instead.
 */
export function projectNodes(cards: ProjectCard[]) {
  return cards.flatMap((card) => {
    const { title, repo, demo, tags } = card.data;
    const metadata = projectMetadata(repo);
    const description = figureText(card.data.description, card.data.figures);
    const author = { "@id": personId };
    const isLanguage = (tag: string) => languages.has(tag.toLowerCase());
    const programmingLanguage = tags.filter(isLanguage);
    const keywords = tags.filter((tag) => !isLanguage(tag));
    const code = {
      "@type": "SoftwareSourceCode",
      "@id": `${site}/#project-${card.id}`,
      name: title,
      description,
      codeRepository: repo,
      author,
      ...(demo ? { url: demo } : {}),
      ...(metadata?.version ? { version: metadata.version } : {}),
      ...(metadata?.doi ? { identifier: metadata.doi } : {}),
      ...(metadata?.license ? { license: metadata.license } : {}),
      ...(programmingLanguage.length ? { programmingLanguage } : {}),
      ...(keywords.length ? { keywords } : {}),
    };
    const link = datasetLink(card);
    if (!link) return [code];
    if (!link.license) throw new Error(`${card.id}: the "${link.label}" link has no license`);
    const dataset = {
      "@type": "Dataset",
      "@id": `${site}/#dataset-${card.id}`,
      name: `${title}: ${link.label}`,
      description,
      url: link.url,
      license: link.license,
      creator: author,
      isBasedOn: { "@id": code["@id"] },
    };
    return [code, dataset];
  });
}
