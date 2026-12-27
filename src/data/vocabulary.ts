// vocabulary.yaml: its schema, and vocabulary.gen.ts, the module the project schema reads its enums
// from. scripts/gen-vocab.mjs runs this file in plain Node, so it imports nothing relative.
// biome-ignore lint/correctness/noNodejsModules: read at build time and by scripts, never in the browser
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";

export const VOCABULARY_FILE = "src/data/vocabulary.yaml";
export const GENERATED_FILE = "src/data/vocabulary.gen.ts";

// Kebab-case for concepts, as in a URL fragment. A property is spelled as the data field it names.
const conceptId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const propertyId = z.string().regex(/^[a-z]+(_[a-z]+)*$/);
const oneLine = z.string().regex(/^[^\n]+$/);

const termSchema = <T extends z.ZodString>(id: T) =>
  z.strictObject({
    id,
    scheme: conceptId,
    prefLabel: oneLine,
    short: oneLine.optional(),
    definition: oneLine.min(10).max(300),
    source: z.url().optional(),
    broader: z.array(id).optional(),
    related: z.array(id).optional(),
    exactMatch: z.array(z.url()).optional(),
    closeMatch: z.array(z.url()).optional(),
    deprecated: z.literal(true).optional(),
    replacedBy: id.optional(),
    // Defined before any data uses it.
    reserved: z.literal(true).optional(),
  });

export const vocabularySchema = z.strictObject({
  schemes: z.array(z.strictObject({ id: conceptId, prefLabel: oneLine, definition: oneLine })),
  concepts: z.array(termSchema(conceptId)),
  properties: z.array(termSchema(propertyId)),
});
export type Vocabulary = z.infer<typeof vocabularySchema>;
export type Concept = Vocabulary["concepts"][number];

export function readVocabulary(file = VOCABULARY_FILE): Vocabulary {
  return vocabularySchema.parse(parse(readFileSync(file, "utf8")));
}

/** vocabulary.gen.ts: the live ids of each concept scheme and of the properties, as Zod enums. */
export function renderGenerated({ schemes, concepts, properties }: Vocabulary): string {
  const live = (entries: Concept[]) => entries.filter((entry) => !entry.deprecated).map((entry) => entry.id);
  const lists = [
    ...schemes
      .filter((scheme) => concepts.some((concept) => concept.scheme === scheme.id))
      .map((scheme) => [scheme.id, live(concepts.filter((concept) => concept.scheme === scheme.id))] as const),
    ["relation", live(properties)] as const,
  ];
  return [
    "// Generated from vocabulary.yaml by `pnpm gen:vocab`. Edit the YAML, then run it.",
    'import { z } from "zod";',
    "",
    ...lists.flatMap(([name, ids]) => {
      const type = name[0].toUpperCase() + name.slice(1);
      return [
        `export const ${name}Ids = ${JSON.stringify(ids)} as const;`,
        `export const ${type} = z.enum(${name}Ids);`,
        `export type ${type} = (typeof ${name}Ids)[number];`,
        "",
      ];
    }),
  ].join("\n");
}
