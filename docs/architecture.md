# Architecture

This is a small static portfolio site. I favour reproducible builds, few moving parts at runtime, and enough automation to keep the published figures current.

```mermaid
flowchart LR
  author[Project markdown files] --> astro[Astro static build]
  stats[src/data/stats.json] --> island[Preact chart island]
  island --> astro
  astro --> dist[dist/ static site]
  dist --> pages[GitHub Pages]

  r9lab[R9lab stats API] --> refresh[refresh-data workflow]
  search[GitHub search] --> refresh
  refresh --> stats
  refresh --> upjson[upstream.json]
  demos[Demo pages' social cards] --> refresh
  repos[Project repos' codemeta.json] --> refresh
  refresh --> cards[cardImages.json and src/assets/cards]
  refresh --> codemeta[codemeta.json]
  cards --> astro
  codemeta --> astro
  upjson --> astro
  upjson --> drift[check-drift issue]
  refresh --> pages

  pr[Pull request] --> ci[CI: lint, typecheck, unit tests, build, Playwright axe/e2e]
  ci --> review[Merge gate]
```

## Runtime shape

- Astro renders the pages statically, with TypeScript in strict mode.
- Technical notes are markdown files in `src/content/notes/` (the `notes` content collection), rendered at `/notes/<id>/`. `src/pages/notes/rss.xml.ts` writes the feed by hand, and `Base.astro` links it from every page.
- Project rows are markdown files under `src/content/projects/`, validated against `ProjectSchema` in `src/data/projectSchema.ts`. A number in a card description is written as `{key}` and defined in the card's `figures` field, with its value, a source URL and an `as_of` date. The card renders each one with `data-source` and `data-as-of` attributes. A number written as a word is a number too: the same figure holds it, with the word as `value`. `tests/e2e.spec.ts` fails on a number that has neither a source nor a date, whether it is digits or one of the words two to twelve, dozen, hundred, thousand and million (not "one", which is always idiom), in project descriptions.
- The homepage is the system map. `src/data/systemMap.ts` fills a `MapInput` from the work graph and `upstream.json`; `systemModel.ts` derives routes, route sets and totals; `systemLayout.ts` lays the figure out at build time; `systemRender.ts` and `systemCards.ts` print the SVG, the cards and the table twin as HTML. `src/scripts/systemMap.ts` only adds selection, search, the keyboard and the hash. A route needs two stations and one library or dataset reached, and a route set appears when three routes pass.
- The work index at `/archive/` renders the same work graph as a table grouped by research stage. A Svelte island adds search, filters and sort to those rows. It keeps this state in the URL. The island uses shadcn-svelte controls with Tailwind utilities and no global reset.
- Site search runs in the browser on a [Pagefind](https://pagefind.app/) index. The `site-search` integration in `astro.config.mjs` indexes the built pages at the end of `astro build` and writes the index to `dist/pagefind/`, so `astro dev` has no search results. `SiteSearch.astro` is the dialog, and `src/scripts/siteSearch.ts` loads the index on the first query. `Base.astro` sets each page's result title and its type and stage filters. `data-pagefind-ignore` keeps an element out of the index.
- `ProjectStory.astro` supplies the content of `/projects/<id>/`. `src/scripts/viewTransition.ts`, inlined into the head by `Base.astro` so its `pagereveal` listener exists before the first render, names the clicked station and the figure for the cross-document view transition between the home page and a project page, then clears the names.

The project schema separates `builds_on` dependencies from development `tooling`, with the merged PRs each project led to (`contributed_to`) and downstream roles. Content sync rejects unknown fields, unresolved references and dependency cycles. The shared palette lives in `src/styles/tokens.css`; the header and footer are `SiteHeader.astro` and `SiteFooter.astro`.

## The CV

[/cv/](https://simonvanlierde.com/cv/) renders from `src/data/cv-public.yaml`. The homepage reads the name; the contact page reads the contact details. Both link to the CV. I export that file and the CV PDF from a separate private repo and commit them here, so a clean checkout builds without access to that repo.

`src/data/cv.ts` validates the export against a Zod schema at build time, so a broken export fails the build instead of rendering an empty page. `src/data/schemaOrg.ts` builds the JSON-LD (structured data for search engines) from the same object. The index and CV carry a ProfilePage about one Person node; `/` adds the WebSite node that names the site in results. The archive carries a CollectionPage and the software and dataset nodes for its projects. Optional CV sections (publications, skills, projects, talks and training, interests) render only when the export carries them. A talk needs only an event; its optional `doi` is the Zenodo deposit of the slides, and the entry links there once it is set. An unaccepted publication stays hidden until it has a preprint DOI to link to.

## Data refresh

`src/data/stats.json` is committed because GitHub Pages serves a static build. The weekly `refresh-data.yml` workflow runs `scripts/fetch-stats.mjs`. The script checks that the public R9lab `/stats` response still has the fields the chart reads. The script stamps `fetched_at` on every successful run, so the workflow commits weekly and then deploys; `as_of` still dates the counts.

If the API is unavailable, blocked, or returns an unexpected shape, the script exits successfully without touching the snapshot. That keeps the last known-good build online, instead of quietly rendering zeros. It prints a `::warning::` line, which shows as an annotation on the workflow run.

The same workflow then runs `scripts/fetch-evidence.mjs` (`pnpm fetch:evidence`). It writes `src/data/upstream.json`: my merged pull requests in other people's repos, from one GitHub GraphQL search with the workflow's token, with the branch each went into and the repo's default branch, and, in a second query, the latest release tag, its date and the release count of each project repo (`releases`, shown on the project card). It keeps the same `as_of` and `fetched_at` dates as `stats.json`, and keeps the file as it is when the search fails. Locally, run it with `GITHUB_TOKEN` set.

It also runs `scripts/fetch-cards.mjs` (`pnpm fetch:cards`). For each card marked `featured: true` with a demo, it cuts a 4:3 close-up from the demo page's `og:image` and writes it to `src/assets/cards/` as a 480x360 PNG. The card's `image_focus` (centre and zoom) picks the part to cut; without one it takes the middle. The script records the file, the image's URL and the fetch date in `src/data/cardImages.json`. Project reading views show the cached close-up when available. A failed fetch keeps that card's last close-up.

When no part of a social card reads well that small, make the close-up by hand: a 480x360 PNG of the live app (a 240x180 CSS-pixel screenshot at 2x), saved as `src/assets/cards/<id>.png`, with `"manual": true` on its entry in `cardImages.json`. The script keeps such an entry and never fetches it. credit-matrix's heatmap is one.

The workflow finishes with `scripts/fetch-codemeta.mjs` (`pnpm fetch:codemeta`). It reads each card repository's `codemeta.json` into committed `src/data/codemeta.json`. Each successful entry gets a `fetched_at` date; a failed or malformed response keeps that repository's last good entry. Missing files are skipped when there is no previous entry. The parser reads the software name, author names, publication date, version, DOI and licence without fetching JSON-LD contexts. These bibliographic fields support software citations; CodeMeta’s `citation` property lists related works and is not a recommended citation for the software. Author emails and other personal fields are not cached. Cards and structured data use this snapshot. A card that repeats its CodeMeta DOI in `links` fails validation during the build.

The ranking, grouping and wording of "Merged upstream" stay hand-kept in `src/data/upstream.ts`, which lists each project's PR numbers. The page names the branch when a PR went into one that is not the repo's default (lca_algebraic's `dev`, for example), since that work is not on the default branch yet.

## Checks

Pull requests and pushes to `main` run `pnpm check`, a production Astro build, and Playwright tests. Accessibility is checked twice (what that covers is in [accessibility.md](accessibility.md)):

- **Static**: Biome's `a11y` rules (`pnpm lint`) flag missing `alt` text, misused ARIA, and click handlers without keyboard equivalents.
- **Runtime**: Playwright runs axe-core over the built page (`tests/a11y.spec.ts`) with the WCAG 2.2 A and AA and best-practice rules, in both colour schemes and after interaction. `tests/e2e.spec.ts` checks the skip link, theme-toggle persistence, and the chart's `aria-pressed` toggles.

## Deployment

Pushing to `main` triggers `deploy.yml`, which builds the site and publishes it to GitHub Pages. For this to work, the Pages source must be set to **GitHub Actions** (Settings → Pages). The refresh workflow starts the deploy workflow with `gh workflow run`, and the deploy workflow holds the `pages` concurrency group, so deployments queue instead of racing.

After a deploy succeeds, the `indexnow` job in `deploy.yml` tells search engines which pages changed (IndexNow). `scripts/indexnow.mjs` maps the files changed since the previous deploy to page URLs: `src/pages/index.astro` is `/`, `src/pages/cv.astro` is `/cv/`, `src/pages/archive.astro` is `/archive/`, `src/pages/notes/index.astro` is `/notes/`, `src/pages/privacy.astro` is `/privacy/`, a note in `src/content/notes/` is its own page plus `/notes/` and `/`, and any other change under `src/` or `public/`, or to the package files or Astro config, counts for the pages and the privacy page. It posts them to `api.indexnow.org` with the key served from `public/<key>.txt`. The key is public by design. A failed ping only prints a warning.

`public/robots.txt` allows every crawler and points at `/sitemap.xml`, which `src/pages/sitemap.xml.ts` writes at build time: all pages, the privacy page and every note with a `lastmod`, plus the project sites other repos publish under this domain. `robots.txt` also names each of those sites' own sitemaps, so crawlers find their inner pages.

Each pull request also gets a preview. Once CI passes, its `preview` job uploads the build as a version of a Cloudflare Worker (`wrangler.jsonc`) whose only deployment is a placeholder page, at `https://pr-<number>-simonvanlierde-site-preview.<account>.workers.dev`. The PR links it as its `preview` deployment. Previews send `X-Robots-Tag: noindex`, so search engines keep to simonvanlierde.com. The job needs a `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit) and `CLOUDFLARE_ACCOUNT_ID` in the `preview` environment's secrets; without them, and on fork PRs, it skips with a notice. Drafts get no preview. When a PR closes or turns draft, `preview-retire.yml` points its alias at a short "preview closed" page, since wrangler cannot delete an alias; run it by hand with PR numbers to retire older ones. Each version's own hashed URL stays up, as Cloudflare cannot delete a version.

`check-drift.yml` runs 30 minutes after `refresh-data.yml` starts. It keeps one issue open while public repos with new commits are missing from this site, or while the site or the profile README links a repo that was renamed, archived or deleted, while `stats.json` was last fetched more than 21 days ago, or while a pinned repo on the GitHub profile is archived or has no card on this site (card means a `repo:` URL in `src/content/projects`). To skip a repo, list it in `.github/drift-ignore`.

The same issue lists what `scripts/evidence-drift.mjs` finds in `upstream.json`: a merged PR that is neither in `src/data/upstream.ts` nor in its `leftOut` list (a PR as `owner/repo#n`, or a whole repo as `owner/repo`), a listed PR the search no longer finds merged, and a `fetched_at` more than 21 days old. It does the same age check on each fetched entry in `cardImages.json` and `codemeta.json`, whose refresh keeps the last good entry when a fetch fails.

It also lists each figure typed into a project file whose `as_of` is more than 30 days old, unless its source is a pull request, issue, release tag or commit, which cannot change. Nothing refetches these figures: reread the source, then update `value` and `as_of`.

Renovate opens one PR a month for minor and patch updates and merges it once CI passes, which triggers a deploy. Major updates get their own PRs and wait for me to merge them.

## Non-goals

- No backend for the portfolio site.
- No runtime database. Research datasets and platform data live in their own repositories and services.
- No release per deploy. Every push to `main` deploys, so the commit is the version: the footer names the commit and links to it. `CHANGELOG.md` lists the changes a visitor would notice under the next version. A tagged release (`package.json` version plus a GitHub release) marks a milestone only: a new sheet, a redesign, or a large content change.

## Citation and provenance pipeline

The refresh scripts fetch and validate source responses in JavaScript. `scripts/metadata.py`
runs citesync's public CLI for citation exports and sourceledger's public `record()` API
for provenance. Its PEP 723 lock pins both tools and their dependencies. Field mappings
stay in citesync's pinned codemeta-drift export; the site does not format citations.

Each helper call stages its outputs before the fetcher publishes them with the accepted
snapshot. Failed exports or ledger writes retain the preceding snapshot, exports and
source records. Stats series and totals are one accepted pair. A local publication
failure restores the preceding files. Source records are canonical JSONL logs; the UI
index is derived from their latest records. The site citation is generated and checked
before CI builds, with committed outputs used for ordinary offline builds.
