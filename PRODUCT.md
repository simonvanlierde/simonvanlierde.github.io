# Product

## Platform

web

## Users

- **Primary:** research software engineers and group leads who want to see what I build and how it
  connects. They skim for about ten seconds, thirty at most, often from a link in a talk or a paper,
  and want to see real, connected tools that people in the field use.
- Researchers in industrial ecology and LCA deciding whether to use, cite or build on a tool. They
  arrive from a README, a DOI landing page or a paper and want its demo, source and citation.
- Collaborators who want the range of the work and a way to reach me.
- People who use one of my small web apps and arrive from duinlab.nl.

## Product Purpose

The site shows the open software I build and improve for industrial ecology: data platforms,
analysis tools, faster libraries, and the checks that keep results reproducible, in my own repos and
in the field's libraries. Success is a reader who sees within seconds what I work on and where it
sits in the field's own software, then uses, checks, cites or adds to one piece of it, or gets in
touch.

## Redesign Scope

The redesign replaces the whole website's information architecture, content presentation,
navigation and visual system. Existing content and working public URLs are inputs; the existing
homepage, its lanes and its reading pane do not constrain the result.

The home is one figure of the work at full width. It arranges my projects and the upstream
libraries I contributed to by the stage of research they serve: collecting data, describing and
linking it, modelling and assessing, analysing at scale, publishing and reusing, with shared
infrastructure underneath. A second reading is the kind of contribution: platform, tool,
performance work, check or standard. The form of the figure (a graph, a grid, an index, a flow) is
chosen by comparing drawn candidates, not fixed here.

Selecting an item shows a compact card in the figure: its name, one line, its dated numbers, what
it connects to, and its demo and source. "Read the story" expands the item into its project page.
The project page is a reading layout with a locator, a small version of the home figure that shows
where the project sits and what it connects to: a tall column beside the story on a wide screen, a
flat strip under the header on a phone. A list of its neighbours with the relation named sits below
the locator. Browser Back returns to the home with the same item selected.

An index lists every project and library as a table that sorts and filters, with what each is built
from and what uses it. It is the figure's text equivalent and works without JavaScript.

CV, notes, contact, privacy, duinlab and 404 each get a layout in the same visual system. Visual
quality and motion that explains a change are acceptance requirements; a working figure alone is
not enough.

## Positioning

The line under my name: "I build and improve the open software industrial ecology runs on: data
platforms, analysis tools, faster libraries, and the checks that keep results reproducible. Where
the field already has a tool, I fix it there."

R9lab is one data platform among the work, next to the benchmarks, the explorer and the checkers.
Each claim is backed by a live demo, a DOI, a release or a merged PR.

## Operating Context

- Readers arrive from a tool's README, a DOI landing page, a paper, a talk, or a
  shared link with a social card. Many read on a phone.
- Selecting an item in the figure shows its card; its story opens on its own page. Demo and source
  links stay explicit and separate.
- duinlab.nl will redirect to `/duinlab/`, so that URL is public.
- Nine project sites are other repos' GitHub Pages served under this domain (`/jsonvet/` and others);
  the sitemap lists them and the site must not shadow their paths.

## Capabilities and Constraints

- Content: a home page with the work, an index, one page per project, the CV, technical notes, a
  `/duinlab/` list, a contact page and a privacy page.
- Most notes open with a paragraph that works alone as a LinkedIn or Bluesky post and links back to
  the note. Reference write-ups may skip it.
- The figure draws my projects, the upstream libraries I sent fixes to, papers, talks, datasets and
  the main third-party software a project depends on. Each item has a `stage` and, for my own
  projects, a kind of contribution. Each project lists what it `builds_on`, its `tooling` and the
  merged PRs it led to (`contributed_to`); "used by" is derived.
- Shipped work is drawn solid. Work in progress that is publicly announced is drawn hollow with a
  date. Nothing unannounced is drawn.
- The small personal web apps are one folded item outside the stages, which opens in place.
- Groupings come from facts, not a hand-set field: R9lab's parts from its own card, the duinlab apps
  from a demo host ending in `.duinlab.nl`, and utilities from copier level `minimal`. Utilities stay
  off the CV.
- A project page carries what the data already holds: description, real figures, demo or install,
  CodeMeta facts (version, licence, DOI, citation), related notes. Flagships may add a longer story.
- Release versions, DOIs and licences come from each repo's cached CodeMeta record; levels from each
  repo's public copier answers. Nothing from the private planning repo (mode, rank, reasons for
  leaving a repo off the CV) enters this repo.
- The CV keeps its dated experience history and exported PDF.
- Links other sites already hold keep working: `/cv/`, `/notes/<slug>/`, `/duinlab/`. The old
  `/archive/` and `/#project-<id>` links follow a project between the archive and selected work.
- Static site built with Astro on GitHub Pages behind Cloudflare. Interactive parts are islands:
  Preact today, Svelte from the redesign on. No cookies, no analytics, no third-party scripts or fonts.

## Brand Commitments

- The lab is spelled "R9lab".
- Wanted role and availability appear in the contact content only. Its presentation follows the
  redesigned navigation and reading views.
- The portrait, its social card and the CV PDF are all rights reserved.
- The vision lives on the about page. Other pages link to it rather than restate it.

## Evidence on Hand

- The R9lab totals are a dated snapshot of the live platform (`src/data/stats.json`, refreshed by a
  scheduled workflow). Historical totals in the CV keep the date of their claim.
- Every other figure names its source and date (`src/data/figures.ts`, each card's `figures`).
- Upstream contributions are real merged PRs (`src/data/upstream.ts`).
- The portrait (`public/portrait.jpg`).
- No testimonials, user counts or citations beyond these exist. Don't invent them.

## Product Principles

1. Show the working thing: a demo, a DOI or a merged PR beats a description.
2. Show how the work connects: every project sits in the figure with what it uses and what uses it.
3. Every number is real and dated.
4. The field's own tools come first: upstream work is ranked by how widely the field uses each tool.
5. One fact lives in one place: metadata comes from the repos, not copied by hand.
6. Three depths: a ten-second glance, a one-minute skim, and a dig for whoever wants it. Nothing
   in a deeper layer is needed to read the layer above, and each deeper layer is one click away.

## Accessibility & Inclusion

WCAG AA in both themes, checked by the axe suite in CI, including interactive states. Any visual of
the work has a text equivalent that is the real content. Targets are at least 24px, 44px where the
layout allows. Reduced motion shows the composed, still state; short colour fades stay.
