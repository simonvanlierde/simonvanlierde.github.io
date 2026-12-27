// biome-ignore lint/correctness/noNodejsModules: read at build time, never in the browser
import { existsSync, readFileSync } from "node:fs";
import { z } from "zod";
// schema.org nodes for the project cards. Kept apart from schemaOrg.ts so the
// unit tests can import it: that file reads the CV export through a Vite-only
// `?raw` import.
import codemeta from "./codemeta.json" with { type: "json" };
import { externals } from "./externals.ts";
import impact from "./impact.json" with { type: "json" };
import { StackName } from "./stack.ts";
import { upstream } from "./upstream.ts";
import { Kind, Stage } from "./vocabulary.gen.ts";

export interface ProjectMetadata {
  doi?: string;
  fetched_at: string;
  sourceId?: string;
  citation?: {
    downloads: { apa: string; bibtex: string; cslJson: string; jsonld: string };
  };
}

export const projectMetadata = (repo: string): ProjectMetadata | undefined =>
  (codemeta as Record<string, ProjectMetadata>)[repo];

/** A DOI as a doi.org URL: the only identifier the project page shows, labelled "DOI". */
export const DOI_URL = /^https:\/\/doi\.org\/10\./;
const httpsUrl = z.url({ protocol: /^https$/ });
// The fields of citesync's node that ProjectMetadata.astro shows, so the only ones the site's node keeps:
// parsing strips the rest.
const CitationNode = z.object({
  "@context": z.literal("https://schema.org"),
  "@type": z.enum(["SoftwareSourceCode", "SoftwareApplication"]),
  version: z.string().optional(),
  // A year, a year and month, a day, or a timestamp; the day must exist.
  datePublished: z
    .union([z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/), z.iso.date(), z.iso.datetime({ offset: true })])
    .optional(),
  // The first DOI of one identifier or a list; any other identifier is dropped.
  identifier: z
    .unknown()
    .transform((value) =>
      [value].flat().find((entry): entry is string => typeof entry === "string" && DOI_URL.test(entry)),
    )
    .optional(),
  // The page links each licence, so only an https URL passes.
  license: z.union([httpsUrl, z.array(httpsUrl)]).optional(),
});

/**
 * The schema.org node citesync exported from the project's codemeta.json (scripts/metadata.py),
 * cut to the fields the project page shows, or undefined for a project without a codemeta.json.
 * Throws on a file that is not a schema.org software node.
 */
export function citationNode(id: string) {
  const file = `public/citations/${id}/citation.jsonld`;
  if (!existsSync(file)) return undefined;
  const parsed = CitationNode.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!parsed.success) throw new Error(`${file} is not a schema.org software node: ${parsed.error.message}`);
  const { "@context": _, identifier, ...node } = parsed.data;
  return { ...node, ...(identifier ? { identifier } : {}) };
}

/** The APA citation citesync wrote beside the node, the text the APA download serves. */
export function citationText(id: string) {
  const file = `public/citations/${id}/citation.apa.txt`;
  return existsSync(file) ? readFileSync(file, "utf8").trim() : undefined;
}

/** A licence URL's label: its last non-empty path segment, "MIT" from spdx.org/licenses/MIT.html. */
export const licenseLabel = (href: string) =>
  new URL(href).pathname
    .split("/")
    .filter(Boolean)
    .at(-1)
    ?.replace(/\.html$/, "") ?? href;

export const roleIds = ["researchers", "builders", "policy", "practitioners", "public"] as const;

// What a relation row may cite: a URL, a path with its line (`docs/x.md:12`), or the basis
// for a claim that has no file, such as "author's statement, 2026-11-19".
const proof = z.union([
  z.url(),
  z.string().regex(/^[\w./-]+:\d+(-\d+)?$/),
  z.string().regex(/^author's statement, \d{4}-\d{2}-\d{2}$/),
]);
const relationRow = z.strictObject({ id: z.string(), proof });
const rows = z.array(relationRow).default([]);
/** The relations whose rows carry a proof; `tooling` is a plain list of project ids. */
export const provenRelations = ["builds_on", "reads", "checked_against", "benchmarks", "contributed_to"] as const;
type ProvenRelation = (typeof provenRelations)[number];
type RelationRow = z.infer<typeof relationRow>;

/** Validate references before deriving links or drawing the work graph. */
export function validateProjectGraph(cards: { id: string; data: Pick<ProjectData, ProvenRelation | "tooling"> }[]) {
  const byId = new Map(cards.map((card) => [card.id, card]));
  if (byId.size !== cards.length) throw new Error("duplicate project id");
  const libraries = new Map(upstream.map((library) => [library.repo, library]));
  const external = new Set(externals.map((item) => item.id));
  for (const card of cards) {
    for (const field of [...provenRelations, "tooling"] as const) {
      const seen = new Set<string>();
      for (const entry of card.data[field] as (string | RelationRow)[]) {
        const id = typeof entry === "string" ? entry : entry.id;
        if (id === card.id) throw new Error(`${card.id}: ${field} cannot reference itself`);
        if (seen.has(id)) throw new Error(`${card.id}: ${field} references "${id}" twice`);
        seen.add(id);
        const valid =
          field === "contributed_to"
            ? libraries.has(id)
            : field === "tooling"
              ? byId.has(id)
              : byId.has(id) || external.has(id);
        if (!valid) throw new Error(`${card.id}: ${field} "${id}" is not a known dependency`);
      }
    }
    for (const row of card.data.contributed_to)
      if (!libraries.get(row.id)?.prs.includes(row.pr))
        throw new Error(`${card.id}: contributed_to ${row.id}#${row.pr} is not a merged PR in upstream.ts`);
  }
  const visited = new Set<string>();
  const visit = (id: string, path: string[]) => {
    if (path.includes(id)) throw new Error(`builds_on cycle: ${[...path, id].join(" → ")}`);
    if (visited.has(id)) return;
    for (const next of byId.get(id)?.data.builds_on ?? []) {
      if (byId.has(next.id)) visit(next.id, [...path, id]);
    }
    visited.add(id);
  };
  for (const card of cards) visit(card.id, []);
}

export const ProjectSchema = z
  .strictObject({
    title: z.string(),
    // One or two honest sentences, plain text.
    description: z.string(),
    // One plain line under the name in the home figure's card.
    line: z.string().optional(),
    repo: z.url(),
    // Primary implementation language by share of the repo, leaving out generated files. A Svelte
    // or Astro project counts as the language its code is written in.
    language: z.enum(["python", "rust", "typescript", "javascript", "shell"]).optional(),
    // Date of the first public release; absent when there is none.
    first_release: z.iso.date().optional(),
    demo: z.url().optional(),
    // The kind of artefact in two or three words ("pre-commit hook"). Fills the
    // plate's left rail.
    artefact: z.string(),
    // The research stage the project serves and the kind of contribution it is (vocabulary.yaml).
    // Required unless the project is personal, and absent when it is.
    stage: Stage.optional(),
    kind: Kind.optional(),
    // Frameworks and services from its manifests, by their names in stack.ts.
    stack: z.array(StackName).default([]),
    tags: z.array(z.string()).default([]),
    // Extra labelled links (publications, datasets, etc.). A dataset link needs
    // the license URL its record gives, for the Dataset node.
    links: z.array(z.strictObject({ label: z.string(), url: z.url(), license: z.url().optional() })).default([]),
    // Every number in the description, written there as `{key}`: the text shown,
    // the page it comes from, and the date the source gives for it (or, when it
    // gives none, the date of the source version it was checked against).
    figures: z
      .record(z.string(), z.strictObject({ value: z.string(), source: z.url(), as_of: z.iso.date() }))
      .default({}),
    // The same for every number in the Markdown body (the story), written there as `{key}`.
    story_figures: z
      .record(z.string(), z.strictObject({ value: z.string(), source: z.url(), as_of: z.iso.date() }))
      .default({}),
    // Project category is independent of its featured selection.
    category: z.enum(["work", "personal", "minor"]).default("work"),
    // NOTE: extracts, serves and could_serve are not read by the home figure; a later page uses them.
    builds_on: rows,
    reads: rows,
    checked_against: rows,
    benchmarks: rows,
    // Each row names one merged PR from upstream.ts that this project led to.
    contributed_to: z.array(relationRow.extend({ pr: z.number().int().positive() })).default([]),
    tooling: z.array(z.string()).default([]),
    extracts: z
      .array(
        z.strictObject({
          reservoir: z.enum(["products", "buildings", "economy"]),
          stock: z.number().nonnegative(),
          unit: z.string().min(1),
          source: z.url(),
          as_of: z.iso.date(),
        }),
      )
      .default([]),
    serves: z.array(z.enum(roleIds)).default([]),
    could_serve: z.array(z.enum(roleIds)).default([]),
    // A featured card leads the work list and shows its demo's social card beside the text.
    featured: z.boolean().default(false),
    // Where a featured card's close-up is cut from its demo's social card: the centre as fractions of the card
    // (x from the left, y from the top) and the zoom, the card's width over the close-up's. Read by
    // scripts/fetch-cards.mjs; 2.5 keeps a 1200px card's close-up at its 480px file size or more.
    image_focus: z
      .strictObject({
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        zoom: z.number().min(1).max(2.5).default(1),
      })
      .optional(),
    // Lowest first, within the category.
    order: z.number().default(0),
  })
  .superRefine((card, ctx) => {
    const personal = card.category === "personal";
    for (const field of ["stage", "kind"] as const)
      if (personal === (card[field] !== undefined))
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: personal ? `a personal project has no ${field}` : `a ${card.category} project needs a ${field}`,
        });
    const doi = projectMetadata(card.repo)?.doi;
    if (!doi) return;
    for (const [index, link] of card.links.entries()) {
      const url = new URL(link.url);
      if (
        ["doi.org", "dx.doi.org"].includes(url.hostname.toLowerCase()) &&
        url.pathname.replace(/\/$/, "").toLowerCase() === new URL(doi).pathname.toLowerCase()
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["links", index, "url"],
          message: "DOI is supplied by CodeMeta; remove the duplicate card link",
        });
      }
    }
  });
export type ProjectData = z.infer<typeof ProjectSchema>;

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

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/**
 * The story's rendered HTML with each `{key}` placeholder in its text swapped for
 * the span Figure.astro draws. Tags (and so attributes) and whole `<pre>` and
 * `<code>` elements are left as they are, so quoted code such as `{a:1,a:2}` or
 * `{rooms}` stays code. Throws like figureParts on a placeholder with no figure
 * or a figure no placeholder uses.
 */
export function storyHtml(html: string, figures: Record<string, Figure> = {}): string {
  const used = new Set<string>();
  // Odd parts are the protected segments the capture group keeps.
  const parts = html.split(/(<pre\b[\s\S]*?<\/pre>|<code\b[\s\S]*?<\/code>|<[^>]*>)/);
  const out = parts
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(/\{(\w+)\}/g, (_, key: string) => {
            const figure = Object.hasOwn(figures, key) ? figures[key] : undefined;
            if (!figure) throw new Error(`"{${key}}" has no entry in story_figures`);
            used.add(key);
            return `<span data-source="${escapeHtml(figure.source)}" data-as-of="${escapeHtml(figure.as_of)}">${escapeHtml(figure.value)}</span>`;
          }),
    )
    .join("");
  const unused = Object.keys(figures).filter((key) => !used.has(key));
  if (unused.length) throw new Error(`story_figures not used in the story: ${unused.join(", ")}`);
  return out;
}

/** The description as plain text, figures filled in. */
export const figureText = (text: string, figures?: Record<string, Figure>) =>
  figureParts(text, figures)
    .map((part) => (typeof part === "string" ? part : part.value))
    .join("");

interface CardLink {
  id: string;
  title: string;
  /** In-page anchor, when the row is not a generated `#project-<id>` card. */
  href?: string;
}

/** Tooling links and their reverse links for the project register. */
export function relatedCards(cards: { id: string; data: Pick<ProjectData, "title" | ProvenRelation | "tooling"> }[]) {
  validateProjectGraph(cards);
  const byId = new Map(cards.map((c) => [c.id, { id: c.id, title: c.data.title }]));
  const related = new Map(cards.map((c) => [c.id, { tooling: [] as CardLink[], toolingFor: [] as CardLink[] }]));
  for (const card of cards) {
    for (const id of card.data.tooling) {
      const target = byId.get(id);
      if (target) related.get(card.id)?.tooling.push(target);
      related.get(id)?.toolingFor.push({ id: card.id, title: card.data.title });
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
 * One node per card: citesync's node (citationNode) with the card's name, description, tags and links
 * over it, so the card owns what the page presents. `facts` keeps citesync's version, DOI, licence and
 * release date; a page that does not show them passes false. Plus a Dataset node for dataset cards
 * (Google's Dataset rich result requires name and description, and Search Console flags one without a
 * license). Throws on a dataset link with no license, so the build fails instead.
 */
export function projectNodes(cards: ProjectCard[], facts: boolean) {
  return cards.flatMap((card) => {
    const { title, repo, demo, tags } = card.data;
    const { "@type": type = "SoftwareSourceCode", ...citation } = citationNode(card.id) ?? {};
    const description = figureText(card.data.description, card.data.figures);
    const author = { "@id": personId };
    const isLanguage = (tag: string) => languages.has(tag.toLowerCase());
    const programmingLanguage = tags.filter(isLanguage);
    const keywords = tags.filter((tag) => !isLanguage(tag));
    const code = {
      "@type": type,
      ...(facts ? citation : {}),
      "@id": `${site}/#project-${card.id}`,
      name: title,
      description,
      codeRepository: repo,
      author,
      ...(demo ? { url: demo } : {}),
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
