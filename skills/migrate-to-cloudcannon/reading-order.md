# Reading order

Which docs to read, in which phase, and when to skip them. The phases themselves are in [SKILL.md](SKILL.md).

`<ssg>` is the directory for the detected SSG, listed in [SKILL.md § Supported SSGs](SKILL.md#supported-ssgs). A file listed under `<ssg>/` that does not exist for your SSG is not needed for it.

## Per-phase reading order

### Phase 1: Audit

1. `migrate-to-cloudcannon/SKILL.md` → detect SSG
2. `migrate-to-cloudcannon/<ssg>/overview.md` → phase summary
3. `migrate-to-cloudcannon/<ssg>/audit.md` → full audit procedure
4. `migrate-to-cloudcannon/audit.md` → when classifying static pages
5. `migrate-to-cloudcannon/headless-cms.md` → if content comes from a headless CMS; also read in Phases 2 and 3

### Phase 2: Configuration

1. `cloudcannon-configuration/SKILL.md` → download the JSON schemas first; this is a gate
2. `cloudcannon-configuration/<ssg>/overview.md` → follow its reading order. It lists every configuration file for the SSG, shared and SSG-only, with when to read each
3. `migrate-to-cloudcannon/page-building.md`, then `migrate-to-cloudcannon/<ssg>/page-building.md` → if audit identified pages for a pages collection or page builder
4. `cloudcannon-snippets/SKILL.md` → if content uses components (MDX components, Nuxt Content MDC components, Svelte components in mdsvex, Hugo or Eleventy shortcodes) or inline HTML

### Phase 3: Content

1. `migrate-to-cloudcannon/content.md`
2. `migrate-to-cloudcannon/<ssg>/content.md`
3. `cloudcannon-configuration/structures.md` → field completeness rule
4. `migrate-to-cloudcannon/<ssg>/page-building.md` → if the audit chose a page builder (routes, block renderer)

### Phase 4: Visual Editing

1. `cloudcannon-visual-editing/SKILL.md` → region types and quick reference
2. `cloudcannon-visual-editing/<ssg>/overview.md` → follow its reading order. It covers setup, the section census and every checklist
3. `migrate-to-cloudcannon/<ssg>/page-building.md` → if page builder (block dispatcher, array editables); its base rules are in `migrate-to-cloudcannon/page-building.md`

### Phase 5: Build

1. `migrate-to-cloudcannon/build.md`
2. `migrate-to-cloudcannon/<ssg>/build.md`

## When to read the optional docs

```
Does the site use components in content (MDX components, Nuxt Content MDC components, Svelte components in mdsvex, Hugo or Eleventy shortcodes)?
├─ Yes → read cloudcannon-snippets skill
│        Does a component have nested children (e.g. Tabs > Tab)?
│        ├─ Yes → read raw.md (repeating parser)
│        └─ No  → template-based.md may suffice
└─ No  → skip all snippet docs

Does the site have inline HTML in .md files (<figure>, <video>, etc.)?
├─ Yes → read cloudcannon-snippets/raw.md
└─ No  → skip

Is the site using Bookshop?
├─ Yes → read cloudcannon-bookshop/SKILL.md before Phase 2
└─ No  → skip

Does the site have static pages with structured/repeated data editors need CRUD over?
├─ Yes → read page-building.md, then <ssg>/page-building.md (pages collection, even without a page builder)
└─ No  → skip

Does the site meet the threshold in page-building.md § Array-based page builder?
├─ Yes → read page-building.md, <ssg>/page-building.md + cloudcannon-configuration/structures.md
└─ No  → skip page builder, use schema-based pages

Is the visual editor behaving unexpectedly?
├─ Yes → read cloudcannon-visual-editing/editable-regions-internals.md
└─ No  → editable-regions.md is sufficient

Is a page not loading in the visual editor?
├─ Yes → check cloudcannon-configuration/collection-urls.md § Troubleshooting
└─ No  → skip

Does the site need to serve more than one language?
├─ Yes → read make-site-multilingual (independent of the migration phases)
│        Are there locale files or per-locale content dirs to fill in?
│        ├─ Yes → translate-site
│        └─ No  → finish the Rosey setup first
└─ No  → skip both multilingual skills
```
