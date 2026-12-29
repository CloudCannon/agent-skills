# Translation fields for keys with no on-page editor **(RCC layer)**

The RCC gives editors an inline editor for each keyed element it can reach on the page. Some keys have none, and editors translate them in fields instead:

- head text: `<title>`, meta and Open Graph descriptions ([tagging.md § 3h](tagging.md#3h-head-text-and-attribute-only-text))
- attribute-only keys: `aria-label`, `title`, alt text
- text outside the `data-rcc` boundary (Phase 5b)
- text that shows only on pages where the locale switcher is hidden (Phase 8)

**MUST NOT** add a collection for `rosey/locales/` to give editors these keys.
**Why:** a locale file is one long list of keys, originals and values, with nothing to show which key belongs where. The RCC doesn't need the collection: it reads the locale files through `data_config` (Phase 5c).

## Put the fields where an editor expects them

Store each translation beside its English counterpart, labelled like any other input:

| Key                                               | Where its translation fields go                              |
| ------------------------------------------------- | ------------------------------------------------------------ |
| Per-page head text                                | The page's front matter, beside the English SEO fields       |
| Site-wide chrome (share labels, listing headings) | A data file with a readable section per area                 |
| A block's attribute (image alt, button label)     | On the block, beside the English field                       |
| A site-wide label (logo alt, icon-button labels)  | Beside the English value, in the same data file              |
| A site-wide fallback (default SEO description)    | Its own fields, beside the fallback, so it's translated once |

Before adding a field, check whether the key can go instead. A label that repeats visible text can point at that text (`aria-labelledby` on the heading) rather than carry its own `aria-label`.

Group a value's translations in a `translations` object beside the English fields, one object per locale. Use this shape for every translation field on the site:

```yaml
seo:
  title: About us
  description: Who we are and how we work.
  translations:
    fr:
      title:
      description:
```

**A head title needs two fields.** The keyed `<title>` is the formatted title (`About us | My Site`), so give the site's title format its own translation field in the site-wide SEO data, and build each locale's value from the translated page title and the translated format.

**A translation field mirrors its source input:** the same type and options. A textarea gets a textarea; a markdown field gets a markdown field with the same toolbar.

**MUST** add the `translations` object to the structure value and to every existing item when the field sits on an array item.
**Why:** every item has every field in its structure value, or the Visual Editor gets `undefined` ([structures.md § Field completeness rule](../cloudcannon-configuration/structures.md#field-completeness-rule-rule-1)).

## Note a blank only where it surprises

- **State the default once,** on the `translations` object input: `comment: Blank fields show the English.` The fields inside get no comment.
- **Give a field its own note only when a blank does something else:** it falls back to another source (a site-wide default, another field), or it hides or removes something. One short line in `comment`. Put fallback chains and detail in the input's `context`.
- **One case per comment.** When a field needs more than a line, or has a second case, put the extra in a `context` whose title names what it covers ("No English description?").
- **No comment that restates the label.** With nothing surprising to say, leave `comment` out.

## Emit the values on the keyed element

The component that renders the key also emits its translations, as JSON on the same element:

| Attribute                                              | For                                            |
| ------------------------------------------------------ | ---------------------------------------------- |
| `data-rosey-value='{"<locale>":"…"}'`                  | The element's own `data-rosey` key             |
| `data-rosey-value-attrs='{"<attr>":{"<locale>":"…"}}'` | Its `data-rosey-attrs-explicit` attribute keys |

```astro
---
const { title, translations } = Astro.props.seo;
const byLocale = Object.fromEntries(
  Object.entries(translations ?? {})
    .map(([code, fields]) => [code, fields?.title])
    .filter(([, value]) => typeof value === "string" && value.trim()),
);
---

<title data-rosey="about:page_title" data-rosey-value={JSON.stringify(byLocale)}>{title}</title>
```

- **MUST emit the attribute even when every locale is blank, from a component that owns the fields.** It marks the key as field-backed, so the merge clears any value the locale file holds and the English shows.
- **MUST NOT emit it from a shared building block (a button, an image) unless the caller passes translations.** Otherwise every instance becomes field-backed, and the RCC translations of the rest are dropped.
- **MUST NOT put a marked element inside an element with its own `data-rosey`.** `rosey generate` reads the HTML before the merge strips the markers, so the outer key's original would include them. The script fails the build on it.
- **Render markdown and rich text before emitting it,** the same way the component renders the English. Rosey injects the value as written, so raw markdown would reach the page.
- **Keys come from the markup.** The merge resolves each key from the element and its ancestors as Rosey does, so UUID namespaces and repeated components need no key map.

## Merge them during the build

Copy [`scripts/merge-field-translations.mjs`](scripts/merge-field-translations.mjs) into `.cloudcannon/`. Run it inside `rosey:build`, after the `mv`, and point `rosey build` at its output:

```json
"rosey:merge": "node .cloudcannon/merge-field-translations.mjs --source _untranslated_site --locales rosey/locales --base rosey/base.json --dest .rosey-build-locales",
"rosey:build": "rm -rf _untranslated_site && mv dist _untranslated_site && npm run rosey:merge && rosey build --source _untranslated_site --locales .rosey-build-locales --dest dist --default-language en --default-language-at-root --exclusions \"\\.(html?)$\""
```

Add `.rosey-build-locales/` to `.gitignore`.

The script copies every locale file into `--dest`, sets each marked key's value from its fields, and strips both attributes from the HTML. A blank field deletes the key from the copy, so `rosey build` keeps the page's own text. The files in `rosey/locales/` are never written: the fields are the only source for these keys.

It fails the build when a marked key is missing from `base.json`, and warns when pages give one key different values.

**MUST copy existing translations into the fields before marking a key.** Once a key is marked, the merge ignores its value in the locale file, so a translation that isn't in a field is lost.

## Limits

- **MUST use fields only for keys the RCC can't reach.** **Why:** the merge replaces the locale file's value for a marked key, so an RCC edit to the same key is silently discarded.
- **There is no out-of-date signal.** When the English changes, nothing flags its translations. Keeping each field beside its English counterpart is the mitigation.
- **Adding a locale adds a field to every `translations` object,** and to the structure values that hold one.
