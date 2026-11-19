import { context } from "../../data/skos.ts";

export function GET() {
  return new Response(JSON.stringify(context, null, 2), {
    headers: { "Content-Type": "application/ld+json; charset=utf-8" },
  });
}
