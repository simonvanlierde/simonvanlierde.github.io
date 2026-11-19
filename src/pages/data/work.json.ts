import { getCollection } from "astro:content";
import { workGraph } from "../../data/workGraph.ts";

export async function GET() {
  return new Response(JSON.stringify(workGraph(await getCollection("projects")), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
