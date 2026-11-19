import { skosTurtle } from "../../data/skos.ts";
import { readVocabulary } from "../../data/vocabulary.ts";

export async function GET() {
  return new Response(await skosTurtle(readVocabulary()), {
    headers: { "Content-Type": "text/turtle; charset=utf-8" },
  });
}
