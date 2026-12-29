# Content from a headless CMS

Read this when the site's content comes from a headless CMS at build time, so the repository holds templates but few or no content files. It adds to the audit, configuration and content phases; the rules in [content.md § API-driven content → local files](content.md#api-driven-content--local-files) still apply.

## Phase 1: audit the CMS, not the repo

The SSG's audit procedure inventories repository files, so on a headless site it finds no content and one catch-all route. Add these steps to the audit:

- **List the routes** from the CMS's link list, or from the scrape (below).
- **Name each census row by its route and its source entry,** since there is no file to name it by.
- **Map each content type** to a collection or a data file, and each block type to a page-builder block.
- **Decide target paths and formats now,** so Phase 2 can configure files that don't exist yet ([cloudcannon-configuration/configuration.md § Generate a baseline](../cloudcannon-configuration/configuration.md#generate-a-baseline)).

## Getting the content

**Ask the user first** for a read-only API token or a content export from the CMS.

Without either, crawl the deployed site, once per locale:

- **Find routes** from the router, the sitemap and `llms.txt`, not only the navigation.
- **Rebuild each entry in the API's shape** from the fields the components read.
- **Record what HTML can't recover:** relation IDs, link types, an empty field versus its default, nested block names.
- **Write the output under `.cloudcannon/migration/scrape/`** ([orchestration.md § Working files](orchestration.md#working-files)), so the CLI baseline doesn't read it as site content.
- **Recover original images.** A framework-optimised image loses its CMS URL. Look for the same asset in `og:image` or on other pages first; otherwise take the widest variant and flag the image for the user to replace from the CMS.
- **Record each rendered image URL with the data path it came from,** for the parity check.

## Field shapes

Map CMS-only shapes to plain front matter rather than copying the API's data shape:

| CMS shape                                                | Front matter                                                                                          |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Asset object                                             | An image path, plus an `_alt` field only where the image renders as `<img>`, `<Image>` or `<picture>` |
| Link object                                              | A URL string                                                                                          |
| Block array that always holds one item                   | An object                                                                                             |
| Rich text                                                | A markdown body, or a rich-text input inside a block                                                  |
| Relation to another entry                                | The entry's ID, through a `select` input; the component looks the entry up                            |
| Datasource or enum list                                  | A data file, or `select` values                                                                       |
| Provenance keys (item IDs, field-type tags, block names) | Dropped, apart from the block discriminator                                                           |

A CSS background image has no `alt`, so it gets no `_alt` field.

## Write one converter

Convert the content with one script, not by hand:

- Emit each block's keys in the order of its structure value.
- Map fields by the shapes above.
- Copy assets under readable names: strip the CMS's hash suffixes, and de-duplicate.
- Fail on an unknown node type or field type, rather than skipping it.
- Follow it with the field-completeness check ([content.md § Field completeness at scale](content.md#field-completeness-at-scale)) and the URL check.

The structure values written in Phase 2 are the converter's blueprint. Phase 2's planned-shape script grows into it.

## Rich text to markdown

Converting a rich-text tree node by node wraps each text run in its own emphasis, giving nested and broken `*`. In the converter:

- Merge adjacent text nodes that share a mark before emitting delimiters.
- Put links inside emphasis, not emphasis inside links.
- Move leading and trailing spaces outside the delimiters.
- Escape markdown characters in text.
- Fail on an unknown node or mark.
- Turn embedded blocks and custom marks into snippets ([`cloudcannon-snippets`](../cloudcannon-snippets/SKILL.md)).

Then compare each page's rendered text with the baseline.

## Parity baseline when the site can't build

When the unchanged site can't build (its content needs API credentials the session doesn't have), save the live HTML of each route as the [parity baseline](content.md#parity-baseline) instead. Compare framework-optimised images through the scrape's image map, not by file name.
