# Multilingual Troubleshooting

Symptom-driven diagnosis for a Rosey/RCC site. Preventative one-line rules live in [gotchas.md](gotchas.md); authoring rules live in [`tagging.md`](tagging.md).

**Start here: almost every multilingual bug renders correctly in the default language.** Rosey doesn't inject translations on the default-language pages, so a polluted key, a stale namespace, or a double-prefixed URL is invisible at `/`. Reproduce on `/{locale}/` — and, on an RCC site, in the Visual Editor — before concluding anything works.

## Symptom → cause → fix

| Symptom                                                                                           | Likely cause                                                                                                    | Fix                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| URLs like `/en/en/about/`                                                                         | Your own routes/permalinks add the default-language prefix, and `rosey build` adds it again                     | Remove the prefix from your routes — see [setup.md Phase 1](setup.md#phase-1-audit-the-site), step 5                                                                         |
| Page 2 of a paginated listing has a duplicate, untranslated copy of every key                     | `data-rosey-root` derived from the computed URL, so `/blog/2/` became root `blog-2`                             | Derive from the template's source identity — [tagging.md § 3e](tagging.md#3e-derive-the-root-from-the-templates-source-identity)                                             |
| Shared chrome produces `blog:pagination:next`, `about:pagination:next`, …                         | `data-rosey-ns` on a shared component inside `<main>`, where `ns` appends to the page root                      | Use `data-rosey-root` instead — [tagging.md § 3d](tagging.md#shared-chrome-inside-main-needs-its-own-root)                                                                   |
| A block loses its translation when an editor drags it to a different column                       | `data-rosey-ns` on a structural wrapper, so the key encodes where the block sits                                | Remove it — [tagging.md § 3g](tagging.md#rule-the-namespace-goes-on-the-component-that-renders-its-own-text)                                                                 |
| Several blocks show the same translation                                                          | Array items with no `_uuid`, or an Astro schema that strips it                                                  | [Several blocks show the same translation](#several-blocks-show-the-same-translation)                                                                                        |
| Browser tab and search snippet stay in the default language                                       | Untagged `<head>` text, which Rosey copies verbatim onto generated pages                                        | Tag it — [tagging.md § 3h](tagging.md#head-title-and-meta-description)                                                                                                       |
| A split-by-directory post's translated title reverted to English                                  | The page was given head keys it must not have                                                                   | [Head keys on split pages](#a-split-by-directory-pages-translated-title-reverted-to-english)                                                                                 |
| Edits save in the Visual Editor but silently never persist                                        | A `data-rosey` key holding `.`, `[`, `]` or `\`                                                                 | [VE saves vanish](#edits-save-in-the-visual-editor-but-never-persist)                                                                                                        |
| A markdown region is permanently stale and its bold/links are uneditable                          | Missing or mismatched `data-type`, or a non-rich bound input                                                    | [Markdown staleness](#a-markdown-field-is-permanently-stale-and-its-formatting-is-uneditable)                                                                                |
| An entry stays out of date over `'` vs `’` (or `--` vs `–`), and resolving it doesn't stick       | The build's markdown renderer curls quotes and dashes; the editor's re-render of the block doesn't              | [Typographic quotes](#an-entry-stays-out-of-date-over-a-curly-quote)                                                                                                         |
| `base.json` originals contain `<svg`, `<!--bookshop-live-->`, or nested markup                    | `data-rosey` on a wrapper holding more than text                                                                | [Mixed children](#mixed-text--non-text-children--tag-only-the-text)                                                                                                          |
| An icon still renders twice after you moved the tag onto an inner `<span>`                        | Locale files still hold the polluted `value`                                                                    | [Delete and reseed](#moving-a-tag-on-an-already-translated-site-needs-a-delete-and-reseed)                                                                                   |
| A locale page's keys don't match any locale entry (`fr/blog/my-post:*`)                           | The root was derived from the prefixed URL                                                                      | [Split-by-directory root alignment](#split-by-directory-pages-derive-the-wrong-rosey-root)                                                                                   |
| The French tag page lists English posts                                                           | An ambient content query that isn't scoped to one locale                                                        | Scope every query — `SKILL.md` Phase 8                                                                                                                                       |
| Links on `/fr/` jump back to English; `/fr/feed.xml` 404s                                         | An absolute or non-`<a>` link Rosey can't rewrite, or a template prefixing extensioned paths                    | [Links on locale pages](#links-on-a-locale-page-go-to-the-wrong-language)                                                                                                    |
| A `/fr/` page's canonical or `og:url` is the English URL; no `/fr/` page in the sitemap           | `rosey build` copies the head verbatim and never writes sitemaps                                                | Add the fix script, and a sitemap step — [setup.md Phase 4](setup.md#fix-the-head-and-sitemap-on-generated-pages)                                                            |
| No locale switcher in the Visual Editor; console: `Failed to resolve module specifier`            | The layout imports the bare `rosey-cloudcannon-connector` on an SSG that doesn't bundle scripts                 | Import `/_rcc/client.mjs`, and run `install-client` in the build — [setup.md Phase 5a](setup.md#5a-import-the-rcc-in-the-root-layout)                                        |
| The locale picker's links 404, or the wrong item is highlighted                                   | Picker doesn't match the URL mode, or is missing `data-rosey-ignore`                                            | [The locale picker](#the-locale-pickers-links-are-broken-or-mis-highlighted)                                                                                                 |
| CloudCannon can't find `rosey/locales/*.json`; "Missing data_config" warnings                     | A `source` key in `cloudcannon.config.yml`                                                                      | [`source` breaks locale resolution](#cloudcannon-cant-reach-roseylocales)                                                                                                    |
| A source post was edited after translating, and later runs skip it forever                        | Part 2's classification is binary — no stale state                                                              | [Silently skipped forever](#a-split-by-directory-file-is-skipped-on-every-later-translation-run)                                                                             |
| Code samples render empty or as live markup on `/fr/` but not `/`; `&lt;head&gt;` became `<head>` | Rosey 2.3.10 decodes one level of HTML entities when it injects a value containing markup                       | [Code samples break](#code-samples-break-on-locale-pages)                                                                                                                    |
| `/_rcc/locales.json` 404s on the built site                                                       | The manifest was never written, or Rosey's default exclusions stripped it on the way through                    | `write-locales` writes it; `rosey build` needs `--exclusions "\.(html?)$"` to let JSON through — [setup.md Phase 4](setup.md#phase-4-make-the-site-rosey-ready-the-pipeline) |
| The build succeeded but there is no `/{locale}/` tree at all                                      | Only the SSG command ran. It never produces locale pages — Rosey does, afterwards                               | Run `npm run build`, with Rosey chained onto it, and make it CloudCannon's build command — [setup.md Phase 4](setup.md#phase-4-make-the-site-rosey-ready-the-pipeline)       |
| **(all-languages-prefixed)** A page has no editable regions at `/about/`                          | `rosey build` relocated the default language to `/{defaultLang}/about/` and left a redirect page at the old URL | Edit `/{defaultLang}/about/`, and prefix the collection's `url` — [setup.md Phase 5e](setup.md#5e-prefix-collection-urls-all-languages-prefixed-mode-only)                   |

## Several blocks show the same translation

**Cause:** their `data-rosey-ns` is empty or missing, so they share one key. Either `_uuid` was never seeded (CloudCannon populates it only when an item is _created_), or the Astro schema doesn't declare `_uuid` and strips it.

**Fix:** run the seeding pass in [tagging.md § Seeding `_uuid` into existing content](tagging.md#seeding-_uuid-into-existing-content-rcc-layer), then rebuild. On Astro, also declare `_uuid` in the content schema.

**Common miss:** the seeding pass anchors on a discriminator key (`_type`/`_component`/`_name`/`_bookshop_name`), so array items that carry text but have no discriminator — counters, icon lists, image `alt` values — are skipped silently. Finish with [the check of the built pages](tagging.md#seeding-_uuid-into-existing-content-rcc-layer) rather than trusting the pass.

## A split-by-directory page's translated title reverted to English

**Cause:** the page was given head keys (`data-rosey` on `<title>`). Its head already comes from its own translated frontmatter, so the key is a second source of truth — and Rosey's wins.

```
frontmatter:      Édition en Markdown | Starter
rosey fr.json:    Editing in Markdown | Starter
built /fr/ page:  Editing in Markdown | Starter     ← frontmatter translation is now dead
```

`write-locales` fills a new key with the English text, so the French is replaced on the first build, before anyone translates anything. Rosey leaves the text alone only when the key isn't in the locale file. Worse, one key used on both `/blog/x/` and `/fr/blog/x/` **silently collapses to a single entry** with one `original` — the default-language one.

**Fix:** remove the head keys from split-by-directory post pages and delete the orphaned keys from every locale file. Make head keys opt-in per page, never a layout-wide default ([tagging.md § Which pages need head keys](tagging.md#which-pages-need-head-keys)).

**Common miss:** a _listing_ route that reads its title from the shared default-language entry **does** still need keys. Triage by where the head text comes from, not by whether the page is per-locale.

## Edits save in the Visual Editor but never persist

**Cause:** the `data-rosey` key contains `.`, `[`, `]` or `\`. A dot usually comes from a nested `data-prop` (`price.prefix`), or from text used as a key ("Node.js").

**Why:** the connector saves with `slug: "<key>.value"`, so the key resolves to a path that doesn't exist and the write is dropped. There is no error. Rosey's build-time substitution matches the whole key string, so the **translated site still renders correctly** — only saving is broken.

**Fix:** correct the key ([tagging.md § 3f](tagging.md#sanitise-dots-out-of-derived-keys-rcc-layer)). Before the next `write-locales`, copy the translations from the old keys to the new ones ([tagging.md § Key data-file arrays by a stable ID](tagging.md#key-data-file-arrays-by-a-stable-id), last item), because it deletes the old keys and their translations. Then rebuild.

**Common miss:** `data-rosey-attrs` (the comma-separated form) also emits dotted keys legitimately. If you see one, check whether it came from there before hunting for a derivation bug — and switch that element to `data-rosey-attrs-explicit`, which the skill requires.

## A markdown field is permanently stale and its formatting is uneditable

**Cause:** the region is missing a `data-type`, has one that doesn't match how the markdown was rendered, or its bound CloudCannon input doesn't resolve to a rich type (`markdown`/`html`).

**Why:** CloudCannon stores the raw markdown source while Rosey captured the rendered HTML. The two can never match, so the entry shows as out of date on every build, and the editor has no rich input to edit the formatting with.

**Fix:** set both, per [tagging.md § Markdown regions](tagging.md#markdown-regions-need-a-matching-data-type-and-a-rich-bound-input-rcc-layer) — `md.render` → `data-type="block"`, `renderInline` → `data-type="text"`, and a `markdown` or `html` input on the bound field.

**The fix is not retroactive.** Existing entries stay stale until the value is touched, or until you rebuild and re-run `rosey generate`.

**Common miss:** a rich field passed through a **slot** bypasses the markdown render entirely, so no `data-type` value is correct — restructure so the component renders the field itself.

## An entry stays out of date over a curly quote

**Seen on Hugo:** the source says `Starter's`. Goldmark's typographer (on by default) builds `Starter’s`, so Rosey's `original` has the curly quote. The Visual Editor re-renders the block in the browser and keeps the straight one. The RCC compares the page's text with `original`, so the entry is out of date on every load. Resolving it writes one form, and the next build restores the other.

**Fix:** none in the site. It's an editor render that doesn't match the build, not a translation problem. Tell the user the entry is safe to leave. Don't turn the typographer off to hide it: that changes the live site's typography.

## Mixed text + non-text children — tag only the text

**Cause:** a `data-rosey` element whose contents are more than text — icons, SVGs, nested components, Bookshop includes.

**Why:** the markup is captured into the source (`base.json` fills with icon `<span>`s, `<!--bookshop-live-->` comments, SVGs) and then, **on translated locales only**, rendered **twice**: Rosey injects the stored `innerHTML` (which contains the icon) into the element while the template still renders the icon as a sibling. The default locale looks fine because Rosey doesn't inject there.

**Fix:** wrap just the text in an inline `<span data-rosey="...">` and move the tag onto it. Then adjust the parent's layout for the extra inline element — a `flex`/`gap` parent usually needs no change, but a parent that relied on the text being a bare text node (an inline `<label>` with a trailing `<span class="required">*</span>`, a button with `justify-content: space-between`) will shift.

```html
<!-- before: captures the SVG -->
<a data-rosey="cta_text" href="/signup">Get Started <svg>…</svg></a>

<!-- after -->
<a href="/signup"><span data-rosey="cta_text">Get Started</span> <svg>…</svg></a>
```

**Common miss:** on an already-translated site, moving the tag doesn't clear the polluted value — see the next section.

## Moving a tag on an already-translated site needs a delete-and-reseed

**Cause:** editing where a `data-rosey` tag sits does not fix existing locale files.

**Why:** keys are name-based, not content-hashed, so the moved tag keeps the same key ID. `write-locales` then refreshes `_base_original` (now clean) but preserves `value` (old, polluted) — the amber "out of date" badge shows, but the stale `value` keeps injecting the doubled icon.

**Fix:** delete the affected keys from every `rosey/locales/*.json`, then run `npm run build`.

With the keys absent, `write-locales` reseeds `value` from the now-clean `original` (text only). Those entries show as untranslated afterward — expected, since the old values were never real translations.

**Common miss:** this works _because_ keys survive the tag move. If keys were content-hashed, the move would mint new keys and orphan the old ones — a different cleanup (see [rcc-v1-to-v2-upgrade.md § B8](rcc-v1-to-v2-upgrade.md#b8-remap-translation-keys)).

## Split-by-directory pages derive the wrong Rosey root

**Cause:** a page built at `/fr/blog/my-post/` derives root `fr/blog/my-post`, which won't match locale entries keyed `blog/my-post:*`.

**Fix:** pass a `roseyRoot` override that strips the locale prefix, so locale pages use the English-equivalent path (`blog/my-post`). Deriving from the template's source identity ([tagging.md § 3e](tagging.md#3e-derive-the-root-from-the-templates-source-identity)) makes this nearly free — the rewrite `blog_fr/my-post` → `blog/my-post` satisfies it directly.

## Links on a `/{locale}/` page go to the wrong language

`rosey build` prefixes root-relative `<a href>` values on every page in a locale directory, generated or SSG-built ([setup.md Phase 4](setup.md#what-rosey-build-rewrites-and-what-it-doesnt)). A link that still points at the default language is one Rosey skips:

| Cause                                                              | Fix                                                                                                                                          |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| An absolute URL to your own site (`https://example.com/about/`)    | Emit root-relative links (`/about/`). On Hugo, `.RelPermalink` / `relURL`, not `.Permalink` / `absURL`                                       |
| The link has `data-rosey-ignore`                                   | Remove it, unless the link is meant to go to the default language ("Read this in English"). Otherwise it belongs only on locale-picker links |
| The URL isn't an `<a href>` (a JS-built link, a `data-` attribute) | Prefix it in the template, skipping paths with a file extension and default-language pages                                                   |
| You're looking at the SSG's dev server or a build without Rosey    | Run `npm run build`. Rosey does the rewriting, so there is nothing to see before it                                                          |

`/fr/feed.xml` 404ing means something prefixed an extensioned path: those files are emitted once, at the root. Rosey leaves them alone, so the prefix came from a template.

## Code samples break on locale pages

**Cause:** a bug in `rosey build` (2.3.10). When it injects a value that contains markup, it decodes one level of HTML entities: a keyed body holding `<code>&lt;head&gt;</code>` comes out as `<code><head></code>`, so the browser treats the sample as a real tag and it renders empty. It happens on every locale, translated or not, because `write-locales` seeds each value from the original. Plain-text values (no markup) keep their entities. The locale files are correct, so only the built page shows it.

**Check:** count `&lt;` in a page with code samples at `/` and at `/fr/`. They should match.

**Fix:** until Rosey fixes it, don't put a key on an element that contains escaped markup.

| Content                                         | Do                                                                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| A few posts with code samples                   | Translate those posts as files (Phase 8, or Hugo setup B) instead of keying their bodies                                       |
| Code blocks inside an otherwise keyed body      | Key the prose elements one by one and leave the code blocks unkeyed — only possible where the template renders them separately |
| A body rendered as one region, files not wanted | Leave that body unkeyed (no `data-rosey`). It stays in the default language on every locale page; tell the user which posts    |

Don't double-escape the locale values to compensate: the RCC editor would show `&lt;` to editors, and a Rosey fix would then break them.

## The locale picker's links are broken or mis-highlighted

Three separate causes:

- **Links to locale URLs get double-prefixed.** Every picker `<a>` needs `data-rosey-ignore` — without it, Rosey rewrites the "switch to default language" link on generated pages and breaks it.
- **The active item is wrong.** Build-time HTML always reflects the default-language perspective, so the highlight needs a small client-side script.
- **Links 404.** The picker must match the Phase 1 step 5 URL mode. In all-languages-prefixed mode the default language lives under `/{defaultLang}/`, so its link must be prefixed too and path parsing must treat the default code as a locale segment; otherwise the default-language link points at `/`, which serves only the redirect page.

See the SSG-specific file for a working picker.

## CloudCannon can't reach `rosey/locales/`

**Cause:** a `source` key in `cloudcannon.config.yml`. With `source: src`, all `data_config` / `collections_config` / `paths` / `file_config` paths resolve relative to it, and CloudCannon cannot reach root-level `rosey/locales/` — there is no `../` support.

**Fix:** remove `source` and prepend its value to the affected paths. Leave `schemas.*.path` alone (root-relative). `npx rosey-cloudcannon-connector init` does this automatically.

**Common miss:** the stock CloudCannon Eleventy starter ships `source: src`, so effectively every Eleventy site built from it hits this. Also check the paths `init` doesn't rewrite — re-read the config it produced and confirm every `source`-relative path moved.

## A split-by-directory file is skipped on every later translation run

**Cause:** you edited the source-language post _after_ its locale copy was translated. [`translate-site`](../translate-site/SKILL.md) Part 2 classifies a file as either untranslated or already-translated — the classification is **binary**, with no stale state and no amber badge.

**Why it's silent:** the locale copy still differs from source, so it stays classified "already translated" and every later run skips it. The Part 1 locale JSON _does_ have staleness detection; Part 2 does not.

**Fix:** re-translate that file explicitly, or diff it against the source file to find what changed. Prevention: finish source-copy edits **before** translating.
