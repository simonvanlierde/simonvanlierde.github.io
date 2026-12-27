import { getCollection } from "astro:content";
import { workGraph, workJsonLd } from "../../data/workGraph.ts";

export async function GET() {
  return new Response(JSON.stringify(workJsonLd(workGraph(await getCollection("projects"))), null, 2), {
    headers: { "Content-Type": "application/ld+json; charset=utf-8" },
  });
}
