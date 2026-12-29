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

- **MUST emit the attribute even when every locale is blank (`{}`), from a component that owns the fields.** It marks the key as field-backed, so clearing a field also clears its old translation and the English shows.
- **MUST NOT emit it from a shared building block (a button, an image) unless the caller passes translations.** Otherwise every instance becomes field-backed: translations made in the Visual Editor are overwritten, and `prepare-translations` leaves the text out of its task file.
- **MUST NOT put a marked element inside an element with its own `data-rosey`.** The outer key's original would include the marker, so the build fails.
- **Emit the finished text.** Add anything the component adds to the English (a site name), and render markdown and rich text the same way. Rosey injects the value as written, so raw markdown would reach the page.
- **Keys come from the markup.** `write-locales` resolves each key from the element and its ancestors as Rosey does, so UUID namespaces and repeated components need no key map.

## How the values reach the page

`write-locales` reads the markers from the built pages, copies the values into `rosey/locales/{code}.json`, and removes the markers from the HTML. The [Phase 4 pipeline](setup.md#phase-4-make-the-site-rosey-ready-the-pipeline) already runs it between `rosey generate` and `rosey build`, so fields need no extra build step.

Each entry it writes from a field is labelled `_from_field`:

```json
{
  "about:page_title": {
    "original": "About us",
    "value": "À propos",
    "_base_original": "About us",
    "_from_field": true
  }
}
```

| `write-locales` finds                                           | Result                                               |
| --------------------------------------------------------------- | ---------------------------------------------------- |
| A filled-in field                                               | The field's value replaces the entry's `value`       |
| An empty field                                                  | The English shows                                    |
| An empty field, and a translation that didn't come from a field | The translation stays, with a warning that prints it |
| Elements sharing a key with different translations              | The last one is used, with a warning                 |
| A marker it can't match to a key in `base.json`                 | The build fails, naming the page and element         |

**Moving existing translations into fields:** add the fields and markers, build, then copy each translation the warning prints into its field. The next build labels those entries `_from_field`.

**Verify:** fill in one field, run `npm run build`, and check that its entry in the locale file has `_from_field` and that the translated page shows the value.

## Limits

- **MUST use fields only for keys the RCC can't reach.** **Why:** each build rewrites a `_from_field` entry from its field, so an edit to the same key in the Visual Editor or the locale file is lost.
- **There is no out-of-date signal.** When the English changes, nothing flags its translations. Keeping each field beside its English counterpart is the mitigation.
- **Adding a locale adds a field to every `translations` object,** and to the structure values that hold one.
