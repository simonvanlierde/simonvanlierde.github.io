// The vocabulary as SKOS: vocabulary.yaml read through the shared JSON-LD context
// (vocabulary.context.json), plus one skos:ConceptScheme per scheme. Published at /vocab/.
import jsonld from "jsonld";
import { Parser, Writer } from "n3";
import { site } from "./projectSchema.ts";
import sharedContext from "./vocabulary.context.json" with { type: "json" };
import type { Vocabulary } from "./vocabulary.ts";

/** Each term's IRI is this plus its id. The shared context holds no base, so it is added here. */
export const NAMESPACE = `${site}/vocab/#`;
const SKOS = "http://www.w3.org/2004/02/skos/core#";
const DCT = "http://purl.org/dc/terms/";
const RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";

/** The published context: the shared one with this site's namespace as base and vocab. */
export const context = { "@context": { ...sharedContext["@context"], "@base": NAMESPACE, "@vocab": NAMESPACE } };

/** The vocabulary as one JSON-LD document that uses the shared context. */
export function skosDocument({ schemes, concepts, properties }: Vocabulary) {
  const entries = [...concepts, ...properties];
  const graph = entries.map((entry) => ({
    ...entry,
    // NOTE: "#id", since JSON-LD resolves a bare id against the base's path and drops its fragment.
    id: `#${entry.id}`,
    "@type": properties.includes(entry) ? [`${SKOS}Concept`, `${RDF}Property`] : `${SKOS}Concept`,
  }));
  const conceptSchemes = schemes.map((scheme) => ({
    id: `#${scheme.id}`,
    "@type": `${SKOS}ConceptScheme`,
    prefLabel: scheme.prefLabel,
    [`${DCT}title`]: scheme.prefLabel,
    [`${DCT}description`]: scheme.definition,
    [`${DCT}license`]: { "@id": "https://spdx.org/licenses/MIT.html" },
    "http://purl.org/vocab/vann/preferredNamespaceUri": { "@value": NAMESPACE },
    [`${SKOS}hasTopConcept`]: entries
      .filter((entry) => entry.scheme === scheme.id && !entry.deprecated && !entry.broader?.length)
      .map((entry) => ({ "@id": NAMESPACE + entry.id })),
  }));
  return { "@context": context["@context"], "@graph": [...conceptSchemes, ...graph] };
}

/** The vocabulary in Turtle, with the usual prefixes. */
export async function skosTurtle(vocabulary: Vocabulary): Promise<string> {
  const nquads: string = await jsonld.toRDF(skosDocument(vocabulary), { format: "application/n-quads" });
  const writer = new Writer({
    prefixes: {
      vocab: NAMESPACE,
      dct: DCT,
      owl: "http://www.w3.org/2002/07/owl#",
      rdf: RDF,
      skos: SKOS,
      vann: "http://purl.org/vocab/vann/",
    },
  });
  writer.addQuads(new Parser({ format: "N-Quads" }).parse(nquads));
  return new Promise((resolve, reject) =>
    writer.end((error: Error | null, result: string) => (error ? reject(error) : resolve(result))),
  );
}
