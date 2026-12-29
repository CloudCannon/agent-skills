# Repo architecture

How this repo is organised, and where a new file belongs — for humans reviewing agent behaviour, and for contributors adding to it.

The rules this layout implements live in [STYLE.md § Repo architecture](STYLE.md#repo-architecture). This file is the map; STYLE.md is the law.

## The shape in one paragraph

Skills are organised by **concern**, never by SSG. A skill owns one concern for every SSG; SSG-specific content lives in a `<ssg>/` directory inside it, holding only what differs. In `cloudcannon-visual-editing`, `react/`, `vue/` and `svelte/` are a framework layer beside the SSG directories, holding rules shared by every SSG that renders that framework. That keeps N SSGs × M concerns from becoming N×M copies of the same rule. Every skill belongs to one of three tiers, and the tier fixes its name, its shape, and whether it keeps state.

## Skills by tier

### Journeys

Long, multi-phase, run once against a site. They keep state in `.cloudcannon/migration/`.

| Skill                    | Purpose                                             | Entry point                                        |
| ------------------------ | --------------------------------------------------- | -------------------------------------------------- |
| `migrate-to-cloudcannon` | Full migration of an existing SSG site, five phases | [SKILL.md](skills/migrate-to-cloudcannon/SKILL.md) |
| `make-site-multilingual` | Rosey setup plus the optional RCC editing layer     | [SKILL.md](skills/make-site-multilingual/SKILL.md) |

### Capabilities

One CloudCannon feature each. Reference-shaped — delegated to by a journey, or entered directly on a site that is already migrated.

| Skill                        | Purpose                                                             | Entry point                                            |
| ---------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------ |
| `cloudcannon-configuration`  | `cloudcannon.config.yml`, collections, inputs, structures           | [SKILL.md](skills/cloudcannon-configuration/SKILL.md)  |
| `cloudcannon-snippets`       | MDX components and inline HTML in the Content Editor                | [SKILL.md](skills/cloudcannon-snippets/SKILL.md)       |
| `cloudcannon-visual-editing` | Editable regions for the Visual Editor                              | [SKILL.md](skills/cloudcannon-visual-editing/SKILL.md) |
| `cloudcannon-dev-server`     | Start the local editing loop under `cloudcannon dev`                | [SKILL.md](skills/cloudcannon-dev-server/SKILL.md)     |
| `cloudcannon-cli`            | The CloudCannon CLI, and operations on hosted sites                 | [SKILL.md](skills/cloudcannon-cli/SKILL.md)            |
| `cloudcannon-sdk`            | The CloudCannon API from code, and the surface the CLI cannot reach | [SKILL.md](skills/cloudcannon-sdk/SKILL.md)            |
| `cloudcannon-bookshop`       | Bookshop sites — how Bookshop works, maintaining it, migrating off  | [SKILL.md](skills/cloudcannon-bookshop/SKILL.md)       |

### Operations

Short, symptom- or task-driven, run against a site that already works.

| Skill            | Purpose                                                           | Entry point                                |
| ---------------- | ----------------------------------------------------------------- | ------------------------------------------ |
| `translate-site` | AI translation of Rosey locale files and per-locale content       | [SKILL.md](skills/translate-site/SKILL.md) |
| `brainstorming`  | Design dialogue before CloudCannon work with more than one answer | [SKILL.md](skills/brainstorming/SKILL.md)  |

## Which skill do I start in?

| The site…                                             | Start at                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------ |
| is not on CloudCannon yet                             | `migrate-to-cloudcannon` — it orchestrates the capabilities  |
| is on CloudCannon, and needs one capability added     | that capability skill directly                               |
| is on CloudCannon, and one feature is misbehaving     | the capability skill that owns it — each has its own gotchas |
| needs to serve more than one language                 | `make-site-multilingual`, then `translate-site`              |
| is being generated in this task (e.g. from WordPress) | `migrate-to-cloudcannon` § Chaining with upstream skills     |
| has a request with more than one sensible answer      | `brainstorming` first, then the skill that owns the work     |
| uses Bookshop (`*.bookshop.yml`, `_bookshop_name`)    | `cloudcannon-bookshop` — maintain it, or migrate it off      |

## File map

```
── migrate-to-cloudcannon (journey) ──────────────────────────
SKILL.md                                ENTRY POINT — phases, handoff readiness, common mistakes
reading-order.md                        Which docs to read in which phase, and when
orchestration.md                        Running phases in subagents, verification, sizing
handoff.md                              Closing with the user — testing boundaries, what to ask
audit.md                                Phase 1 shared rules — classifying static pages
page-building.md                        Phase 2/4 shared rules — pages collection, page builder, blocks
content.md                              Phase 3 shared rules — front matter, styled HTML, block extraction
headless-cms.md                         Phases 1–3 when content comes from a headless CMS
build.md                                Phase 5 shared rules — build verification, build command
cc-friendly-conventions.md              Shared-UI treatment table
astro/overview.md                       ENTRY POINT for Astro — phase links
astro/audit.md                          Phase 1: site analysis
astro/content.md                        Phase 3: Zod schema, .astro extraction, src/assets images
astro/build.md                          Phase 5: cache, bundle and typography checks
astro/page-building.md                  Phase 2/4: catch-all route, Zod union, BlockRenderer
astro/cc-friendly-conventions.md        Pre-migration scaffolding conventions
hugo/overview.md                        ENTRY POINT for Hugo — phase links
hugo/audit.md                           Phase 1: site analysis
hugo/content.md                         Phase 3: file conventions, page bundles, data files
hugo/build.md                           Phase 5: parity checks, build command table
hugo/page-building.md                   Phase 2/4: pages collection, content_blocks dispatcher
eleventy/overview.md                    ENTRY POINT for Eleventy — phase links, quick checks
eleventy/audit.md                       Phase 1: site analysis, parity baseline, sectioning
eleventy/content.md                     Phase 3: page files, directory data, computed data, data files
eleventy/build.md                       Phase 5: parity checks, build command
eleventy/page-building.md               Phase 2/4: block includes, dispatcher, page files
nextjs/overview.md                      ENTRY POINT for Next.js — static export scope, quick checks
nextjs/audit.md                         Phase 1: router and export readiness, content sources
nextjs/content.md                       Phase 3: content loader, [slug] routes, MDX, data files
nextjs/build.md                         Phase 5: export settings, build command
nextjs/page-building.md                 Phase 2/4: pages collection, [slug] route, block map
nuxt/overview.md                        ENTRY POINT for Nuxt — static generation scope, quick checks
nuxt/audit.md                           Phase 1: static generation readiness, content sources, MDC
nuxt/content.md                         Phase 3: Nuxt Content collections, own loaders, content in .vue files
nuxt/build.md                           Phase 5: clean build, render errors, build command
nuxt/page-building.md                   Phase 2/4: pages collection, catch-all page, block map
sveltekit/overview.md                   ENTRY POINT for SvelteKit — adapter scope, quick checks
sveltekit/audit.md                      Phase 1: static output readiness, content sources, routes
sveltekit/content.md                    Phase 3: server loads, mdsvex, content in .svelte and .ts files
sveltekit/page-building.md              Phase 2/4: pages collection, rest route with entries, block map
sveltekit/build.md                      Phase 5: clean build, prerender errors, build command
scripts/*.sh                            Automation (audit-astro, audit-hugo)

── make-site-multilingual (journey) ──────────────────────────
SKILL.md                                ENTRY POINT — the two layers, starting point, SSG detection
setup.md                                The main workflow — nine phases, plus the checklist
tagging.md                              Phase 3 in full — every data-rosey/-ns/-root authoring rule
translation-fields.md                   Phase 5d: fields for keys the RCC can't reach, and their merge
gotchas.md                              Preventative one-line rules
troubleshooting.md                      Symptom → cause → fix for builds that translate wrongly
migrating-from-i18n.md                  Replacing an existing i18n system, before setup
rcc-v1-to-v2-upgrade.md                 RCC v1 → v2, an alternative to setup
astro/overview.md                       Astro: root derivation, head/SEO, taxonomy routes
hugo/overview.md                        Hugo: choosing a setup (A/B/C), shared rules, setup C
hugo/native-multilingual.md             Hugo setup A: Hugo languages + i18n tables, no Rosey
hugo/hybrid.md                          Hugo setup B: Hugo languages for content, Rosey for UI
eleventy/overview.md                    Eleventy: tagging, taxonomy scoping, link localization
scripts/fix-rosey-pages.mjs             Build step: canonical, og:url, alias redirects
scripts/merge-field-translations.mjs    Build step: merges translation fields into a build-only locale copy

── cloudcannon-configuration (capability) ────────────────────
SKILL.md                                ENTRY POINT — the schema gate, invalid keys, symptoms
json-schemas.md                         Querying the authoritative schemas
troubleshooting.md                      Symptom → fix, when configuration is already wrong
configuration.md                        Phase 2 base: baseline, review, customize, shared checklist
cloudcannon-cli-guide.md                Generating and validating config with the CLI
structures.md                           Inline vs split, previews, field completeness
schemas.md                              One collection, many schemas; _schema; remove_extra_inputs
inputs.md                               Where _inputs live, how keys match fields, value_key
validation.md                           Input validation — when to add it, keys per type, patterns
collection-urls.md                      URL patterns — placeholders, trailing slash, troubleshooting
build-commands.md                       build/install commands — where each build step goes
server-features.md                      Live site needs a server — gating the CloudCannon build, editing fallbacks
monorepos.md                            Sites in a subfolder, several sites per repo — config path, path bases
routing.md                              Headers, redirects and rewrites in .cloudcannon/routing.json
scheduled-builds.md                     Scheduled builds — _schedule.txt, the future-content filter
configuration-gotchas.md                Cross-SSG pitfalls — select inputs, _editables, previews, data refs
astro/overview.md                       ENTRY POINT for Astro — reading order
astro/configuration.md                  Astro: build values, Zod schema unions, image paths
astro/collection-urls.md                Astro: glob-loader slug, trailingSlash
astro/configuration-gotchas.md          Astro: .astro pages, TypeScript config, Zod unions
hugo/overview.md                        ENTRY POINT for Hugo — reading order
hugo/configuration.md                   Hugo: CLI baseline fixes, section collections, site config as data, build
hugo/collection-urls.md                 Hugo: [full_slug], page bundles, _index.md, permalinks
hugo/configuration-gotchas.md           Hugo: Goldmark, taxonomies, quoted numbers, front matter
hugo/scheduled-builds.md                Hugo: buildFuture, the schedule from hugo list future
eleventy/overview.md                    ENTRY POINT for Eleventy — reading order
eleventy/configuration.md               Eleventy: CLI baseline fixes, collections, data files, images
eleventy/collection-urls.md             Eleventy: default paths, permalink front matter and directory data
eleventy/configuration-gotchas.md       Eleventy: rich text inputs per template engine
nextjs/overview.md                      ENTRY POINT for Next.js — reading order
nextjs/configuration.md                 Next.js: CLI baseline fixes, next.config, collections, images
nextjs/collection-urls.md               Next.js: route segments, trailingSlash, .html paths
nuxt/overview.md                        ENTRY POINT for Nuxt — reading order
nuxt/configuration.md                   Nuxt: CLI baseline fixes, nuxt generate, reachable pages, collections, images
nuxt/collection-urls.md                 Nuxt: page files, Nuxt Content paths, numeric ordering prefixes
sveltekit/overview.md                   ENTRY POINT for SvelteKit — reading order
sveltekit/configuration.md              SvelteKit: CLI baseline fixes, adapter-static, entries, server sites, images
sveltekit/collection-urls.md            SvelteKit: route folders, groups, trailingSlash

── cloudcannon-snippets (capability) ─────────────────────────
SKILL.md                                ENTRY POINT — when/why/which approach
snippets.md                             Concepts — config patterns, MDX component rules, raw HTML snippets
template-based.md                       Template-based snippet workflow
raw.md                                  Raw snippet syntax, all parser types
built-in-templates.md                   MDX templates vs import bundle, parser internals
gotchas.md                              Preventative rules — pitfalls and workarounds
troubleshooting.md                      Symptom index, routing to the rule that owns each fix
astro/overview.md                       ENTRY POINT for Astro — MDX stack, auto-import
hugo/overview.md                        ENTRY POINT for Hugo — shortcodes, built-in imports
eleventy/overview.md                    ENTRY POINT for Eleventy — shortcodes, includes, raw tags
nextjs/overview.md                      ENTRY POINT for Next.js — @next/mdx, next-mdx-remote, shared components map
nuxt/overview.md                        ENTRY POINT for Nuxt — markdown settings, MDC components as raw snippets
sveltekit/overview.md                   ENTRY POINT for SvelteKit — mdsvex auto-import plugin, braces in body text

── cloudcannon-visual-editing (capability) ───────────────────
SKILL.md                                ENTRY POINT — region types, workflow, checklist
editable-regions.md                     Region types, attribute reference, decision tree
editable-regions-internals.md           ON DEMAND — lifecycle trace, JS API, quirks
custom-editor-tooling.md                ON DEMAND — building editor-only tools on the JS API
troubleshooting.md                      Symptom → fix, when regions misbehave
visual-editing.md                       Phase 4: section census, completeness checklist, pre-handoff sweep
visual-editing-reference.md             ON DEMAND — pattern reference, do not read front to back
react/visual-editing-reference.md       ON DEMAND — React in any SSG: registration, EditableRegions, JSX, blueprints
vue/visual-editing-reference.md         ON DEMAND — Vue in any SSG: registration, EditableRegions, templates
svelte/visual-editing-reference.md      ON DEMAND — Svelte in any SSG: registration, EditableRegions, markup, rich text, blueprints, context
astro/overview.md                       ENTRY POINT for Astro — reading order
astro/visual-editing.md                 Phase 4: setup, infrastructure checklist, Astro items
astro/visual-editing-reference.md       ON DEMAND — pattern reference, do not read front to back
astro/troubleshooting.md                Astro: symptom → fix
hugo/overview.md                        ENTRY POINT for Hugo — reading order
hugo/visual-editing.md                  Phase 4: module setup, infrastructure checklist, Hugo items, local checks
hugo/visual-editing-reference.md        ON DEMAND — partials-only re-render, ENV_CLIENT, editor's Hugo
hugo/troubleshooting.md                 Hugo: symptom → fix
eleventy/overview.md                    ENTRY POINT for Eleventy — Liquid or Nunjucks path, reading order
eleventy/visual-editing.md              Phase 4: plugin setup per path, infrastructure checklist, local checks
eleventy/visual-editing-reference.md    ON DEMAND — includes as components, the config in the browser, Nunjucks
eleventy/troubleshooting.md             Eleventy: symptom → fix
nextjs/overview.md                      ENTRY POINT for Next.js — EditableRegions root, reading order
nextjs/visual-editing.md                Phase 4: layout root, gated editor loader, component map
nextjs/visual-editing-reference.md      ON DEMAND — client-safe components, router hooks, MDX bodies
nextjs/troubleshooting.md               Next.js: symptom → fix
nuxt/overview.md                        ENTRY POINT for Nuxt — EditableRegions root, reading order
nuxt/visual-editing.md                  Phase 4: layout root, isCustomElement, gated client plugin, component map
nuxt/visual-editing-reference.md        ON DEMAND — registered components take props, array blueprints, Nuxt Content bodies
nuxt/troubleshooting.md                 Nuxt: symptom → fix
sveltekit/overview.md                   ENTRY POINT for SvelteKit — EditableRegions root, reading order
sveltekit/visual-editing.md             Phase 4: root layout root, gated onMount import, component map
sveltekit/visual-editing-reference.md   ON DEMAND — registered components take props, $app modules, markdown bodies
sveltekit/troubleshooting.md            SvelteKit: symptom → fix
scripts/setup-editable-regions-astro.sh Astro only — installs package, wires Astro integration

── cloudcannon-bookshop (capability) ─────────────────────────
SKILL.md                                ENTRY POINT — detection, SSG support, maintain or migrate
bookshop.md                             How Bookshop works — component library, bookshop.yml, generate, live editing
maintaining.md                          Changing a site that stays on Bookshop
migrating-to-editable-regions.md        Bookshop → editable regions — step order, structures, rename, removal
troubleshooting.md                      Symptom → cause → fix, on Bookshop sites and mid-migration
astro/overview.md                       ENTRY POINT for Astro — reading order
astro/bookshop.md                       Astro: bookshop:live, the integration, the glob dispatcher
astro/migrating-to-editable-regions.md  Astro: components, dispatcher and integration swaps
astro/troubleshooting.md                Astro: symptom → fix
hugo/overview.md                        ENTRY POINT for Hugo — reading order
hugo/bookshop.md                        Hugo: the bookshop partials, the module, env_bookshop_live
hugo/migrating-to-editable-regions.md   Hugo: partial moves, call rewrites, component SCSS, module swap
hugo/troubleshooting.md                 Hugo: symptom → fix
eleventy/overview.md                    ENTRY POINT for Eleventy — reading order
eleventy/bookshop.md                    Eleventy: where things live, template tags, live editing
eleventy/migrating-to-editable-regions.md Eleventy: include moves, tag rewrites, structure files, plugin removal
eleventy/troubleshooting.md             Eleventy: symptom → fix
nextjs/overview.md                      ENTRY POINT for Next.js — structures only, reading order
nextjs/bookshop.md                      Next.js: where things live, the React connector, what doesn't apply
nextjs/migrating-to-editable-regions.md Next.js: component map, block props, removing the connector
nextjs/troubleshooting.md               Next.js: symptom → fix
nuxt/overview.md                        ENTRY POINT for Nuxt — structures only, reading order
nuxt/bookshop.md                        Nuxt: where things live, the visual editor connector, what doesn't apply
nuxt/migrating-to-editable-regions.md   Nuxt: component map, block props, removing the connector
nuxt/troubleshooting.md                 Nuxt: symptom → fix
sveltekit/overview.md                   ENTRY POINT for SvelteKit — <Bookshop> dispatcher, connector, reading order
sveltekit/bookshop.md                   SvelteKit: where things live, the <Bookshop> component, live editing
sveltekit/migrating-to-editable-regions.md SvelteKit: component map by Bookshop name, replacing <Bookshop> calls
sveltekit/troubleshooting.md            SvelteKit: symptom → fix

── cloudcannon-dev-server (capability) ───────────────────────
SKILL.md                                ENTRY POINT — the loop, the rebuild rule, the build command
setup.md                                Prerequisites, what `cloudcannon dev` does, the build, ports
dev-server-api.md                       The `/__api` surface and the event stream
troubleshooting.md                      Symptom → cause → fix for the server itself
scripts/watch-build.mjs                 OPTIONAL — rebuild when a source file changes

── cloudcannon-cli (capability) ──────────────────────────────
SKILL.md                                ENTRY POINT — local/remote split, the live-site rule
commands.md                             The command surface, and querying documentation.json
authentication.md                       Credential methods, precedence, storage, CI
editing-sessions.md                     `sites files` — staging, committing, discarding
troubleshooting.md                      Symptom → cause → fix

── cloudcannon-sdk (capability) ──────────────────────────────
SKILL.md                                ENTRY POINT — routing, the write gate, requirements
client.md                               Constructing the client; why it reads no credentials itself
resources.md                            Sub-client hierarchy, UUID addressing, pagination, return types
api-surface.md                          Reading the shipped method list; the raw client.fetch escape hatch
editing-sessions.md                     Writing files to a hosted site through the SDK
troubleshooting.md                      Symptom → cause → fix

── translate-site (operation) ────────────────────────────────
SKILL.md                                ENTRY POINT — which part applies
locale-files.md                         Part 1 — rosey/locales/{code}.json (most sites)
content-directories.md                  Part 2 — per-locale content directories
scripts/*.mjs                           prepare/merge for locale files and content

── brainstorming (operation) ─────────────────────────────────
SKILL.md                                Single file — design dialogue, then hand off
```

## Maintainers: extending these skills

**New rule** — one file owns it; everything else links. If it feels like it belongs in three places, write it once and add one-line pointers. See [STYLE.md](STYLE.md).

**New shell script** — put it in the relevant skill's `scripts/` directory, document it in that skill's `scripts/README.md`, and reference it from the phase doc that runs it.

**New SSG** — follow the checklist in [STYLE.md § Adding a new SSG](STYLE.md#adding-a-new-ssg). Never create a skill named after an SSG.

**New skill** — pick its tier first (journey, capability, or operation); the tier fixes the name and the entry shape. Start from a skeleton in [templates/](templates/), then add it to the tier tables above and to the README.

**Every change** — `npm run check` must pass. It verifies formatting, that every relative link and `#anchor` resolves, and that each `SKILL.md`'s frontmatter `name` matches its directory.

**Any change touching the CLI or the SDK** — `npm run check:claims` must also pass. It reads the shipped `@cloudcannon/cli` and `@cloudcannon/sdk` packages and verifies that every flag on a `cloudcannon …` command, and every SDK method named in prose, still exists. A flag mentioned in prose without its command is not checked. It needs those packages present, which is why it is separate from `npm run check`.

`--install` fetches the pinned versions under a temp prefix outside the repo and runs the check against them:

```sh
npm run check:claims -- --install
```

**MUST NOT install them into this repo's `node_modules`.** Doing so re-resolves its own `devDependencies`, which can move prettier a minor version. A minor prettier release is free to change how it normalises quotes in YAML samples, and the next `npm run format` then rewrites unrelated files. The check needs no dependencies of its own, so it has no reason to touch the tree at all.

To check against a copy already on disk — a release candidate, or a local build — point the check at it instead. It reports the version, and warns when it is not the one the claims were verified against:

```sh
npm run check:claims -- --cli-dir ../cli --sdk-dir ../sdk   # or CC_CLI_DIR / CC_SDK_DIR
```

CI runs the same `--install` command, so a PR fails only when a doc is wrong and never because a package shipped. **The pins live in one place: `documentedPackages` in `package.json`.** Bump them there deliberately, and re-check the claims when you do.

### Before bumping a pin

`check:claims` runs one direction only: every flag and method it checks has to exist. It is blind to the opposite case — surface the package gained that the skills have never mentioned. Nothing fails, because there is no claim to falsify.

```sh
npm run diff:surface                      # pinned → latest published
npm run diff:surface -- --cli-to 0.0.20   # a specific version
```

It diffs `documentation.json` and the SDK's `.d.ts` files between the two versions and says, for each name that appeared or vanished, whether the skills already cover it:

```
  + dev --host                                         documented at skills/cloudcannon-dev-server/setup.md:28
  + sites update-build-config --environment-variables  UNDOCUMENTED
```

**Don't reach for the changelog instead.** Neither package ships one, and their GitHub releases are generated from PR titles, so a release that adds two flags can read "Add some requested options". Read the PR bodies for _semantics_ — a default that changed, a flag that means something new — and let the diff cover existence, which is all `check:claims` can police.
