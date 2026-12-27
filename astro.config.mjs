// @ts-check

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import preact from "@astrojs/preact";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { close, createIndex } from "pagefind";

// The commit this build came from, for the title block's "Site rev". Actions sets
// GITHUB_SHA; a local build asks git. A build without git (a tarball, a container)
// still builds, and the title block then links the repo instead.
function buildSha() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}
const sha = buildSha();
// Platforms cache a preview by image URL, so the card URL carries the PNG's hash.
const ogVersion = createHash("sha256").update(readFileSync("public/og.png")).digest("hex").slice(0, 8);

/** @type {import("astro").AstroIntegration} */
const siteSearch = {
  name: "site-search",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const path = fileURLToPath(dir);
      try {
        const { index, errors } = await createIndex({ excludeSelectors: ["svg", "#sm-kbdesc", ".sm .phone"] });
        if (!index || errors.length) throw new Error(errors.join("\n") || "Pagefind index did not start");
        const added = await index.addDirectory({ path, glob: "**/index.html" });
        if (added.errors.length || !added.page_count) {
          throw new Error(added.errors.join("\n") || "Pagefind found no pages");
        }
        const outputPath = join(path, "pagefind");
        const written = await index.writeFiles({ outputPath });
        if (written.errors.length) throw new Error(written.errors.join("\n"));
        // siteSearch.ts draws its own dialog, so Pagefind's ready-made UI and highlighter would ship unused.
        for (const file of await readdir(outputPath)) {
          if (/-(ui|highlight)\.(js|css)$/.test(file)) await rm(join(outputPath, file));
        }
        logger.info(`Indexed ${added.page_count} pages with Pagefind`);
      } finally {
        await close();
      }
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: "https://simonvanlierde.com",
  base: "/",
  security: {
    csp: {
      directives: ["default-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"],
      // Pagefind uses WebAssembly. JavaScript eval stays blocked.
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"] },
      // Shiki supplies token colors through inline style attributes.
      styleDirective: {
        resources: [
          { resource: "'self'", kind: "element" },
          { resource: "'unsafe-inline'", kind: "attribute" },
        ],
      },
    },
  },
  integrations: [preact(), svelte(), siteSearch],
  // Fenced code: both themes' colours land as CSS variables, and global.css picks one by colour-scheme.
  // The high-contrast pair clears 4.5:1 on --surface in both themes.
  markdown: {
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
      defaultColor: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    define: {
      "import.meta.env.SITE_SHA": JSON.stringify(sha),
      "import.meta.env.OG_VERSION": JSON.stringify(ogVersion),
    },
  },
});
