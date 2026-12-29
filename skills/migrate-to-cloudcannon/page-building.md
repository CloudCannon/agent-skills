# Page building

Read when the audit's census sends pages to a `pages` collection or a page builder. These rules apply to every SSG; the SSG's `page-building.md` adds the routes, templates and block dispatcher.

## When to reach for a page builder

Classify each page with [audit.md § Classifying static pages](audit.md#classifying-static-pages) first. For a page the census sends to the `pages` collection, pick the approach here.

**MUST:** default to a page builder for unique-layout pages the project owns. Source editables are the exception.
**Why:** a page builder lets editors add, remove and reorder sections and create new pages without a developer. Source editables allow none of that: the structure is frozen in the template, and editors and developers share one file. Choosing a page builder that turns out bigger than needed costs little; choosing source editables for a page editors outgrow means migrating it again.

Any one of these signs means a page builder:

- The page has 2+ distinct content sections (hero, features, testimonials, CTA)
- 5+ separate strings on the page would need source editables
- Its sections look like ones on other pages, or could become blocks other pages use

Use source editables only when all of these hold:

- The page is one of only 1–2 pages like it
- Its content rarely changes
- Editors won't need to add pages like it
- Its structure stays with the developer, and editors only change text in place

| Signal                                                                  | Use                                                | Why                                                                                                                                                       |
| ----------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editors need to add, remove or reorder sections without engineering     | Page builder                                       | It's the only approach that gives editors array-level control.                                                                                            |
| Sections reappear on other pages, or could                              | Page builder                                       | Shared blocks only pay off when editors can address them.                                                                                                 |
| Editors should be able to create more pages like it                     | Page builder                                       | A creatable schema lets editors build new pages without a developer.                                                                                      |
| Several pages need a page builder                                       | One `pages` collection with a schema per page type | One collection with several schemas scales; a collection per page doesn't.                                                                                |
| Page is structurally unique and mostly free prose (a long-form article) | `default` schema in `pages`                        | A markdown body is enough.                                                                                                                                |
| Every source-editable condition above holds                             | Source editables (the exception)                   | See [visual-editing-reference.md § When to use source editables](../cloudcannon-visual-editing/visual-editing-reference.md#when-to-use-source-editables). |

A section that needs rendered components is blocks — see the source-editable caveats in [visual-editing-reference.md § When to use source editables](../cloudcannon-visual-editing/visual-editing-reference.md#when-to-use-source-editables).

## Choose the page types editors can create

Review the audit's component inventory for components used on more than one page. A page type built from them is a candidate for a creatable schema, so editors can create more pages of that type without a developer. For each one:

- **Add** a schema in `.cloudcannon/schemas/` with representative front matter — see [schemas.md](../cloudcannon-configuration/schemas.md).
- **Offer** it on the Add button with an editor it can open in — see [configuration.md § New files and the Add button](../cloudcannon-configuration/configuration.md#new-files-and-the-add-button).
- **Add** the rendering for it — see the SSG's `page-building.md`.

Check whether the base layout supports a generic title-and-body page. If it does, add a `default` schema for simple markdown pages.

One-off pages with their own route (homepage, contact, 404) get a schema for editing, but stay off the Add button: a second copy would have no route of its own. A page whose route does more than render content, such as a form bound to that route, keeps its route this way, whatever its section count. See [configuration.md § New files and the Add button](../cloudcannon-configuration/configuration.md#new-files-and-the-add-button).

## Array-based page builder

A schema with a `content_blocks` array lets editors assemble pages from reusable blocks in any order. A page the section above sends to a page builder gets one when the site has 3+ reusable block components (heroes, banners, features, CTAs, testimonials, rich text). With fewer, it gets a schema of its own whose fields are its sections, in the same `pages` collection.

Define the structures during the configuration phase. **Why:** the content phase uses them as the blueprint for field completeness. The full structures reference (inline vs split, field completeness, previews, deriving from components) is in [structures.md](../cloudcannon-configuration/structures.md).

### Schema structure

```yaml
_schema: page_builder
title:
description:
meta_title:
image:
hero_content:
draft: false
content_blocks: []
```

Give each page one `<h1>`. Keep it where the site's own pages put it: in the first block when its blocks open with a hero heading, otherwise from `title` above the blocks.

When a block's rich-text field opens with a heading in most of its instances, as when a template passes a whole HTML slot, give the block an optional `heading` input and keep the rest as the body. Render the heading as the same element with the same classes, and check with a script that heading plus body rebuild each old value.
**Why:** a heading field gives editors a clear place to type, and the block a sidebar label.

**When the site is multilingual, or languages are planned,** render each object sub-array's items through a registered component and seed `_uuid` on every block and item during the migration, so [`make-site-multilingual` § 3g](../make-site-multilingual/tagging.md#3g-namespacing-arrays-and-page-builder-blocks) doesn't rebuild the same arrays. Check its precondition first: an item can be its own component only when it renders correctly from its own fields.

### Structures

Define a structure for each block type, with the key the SSG's dispatcher reads to pick the block's template as the discriminator. For 5+ block types, use the [split co-located approach](../cloudcannon-configuration/structures.md#split-co-located-approach-5-block-types).

### Reference blocks vs inline blocks

| Kind            | Shape                                                                             | Use for                                                                           |
| --------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Inline block    | Full data lives on the block instance in the page array                           | One-off content unique to this page (hero copy, page-specific CTA)                |
| Reference block | The block in the page array is only a type marker; its template reads a data file | Shared content reused across pages (CTA banner, testimonial list)                 |
| Combined        | Reference block plus per-instance props                                           | Shared body copy from a data file, with per-instance `background` and `textColor` |

Editors get visual editing on reference blocks through `@data[key]` regions — see [visual-editing-reference.md § Shared-data / computed-content handling](../cloudcannon-visual-editing/visual-editing-reference.md#shared-data--computed-content-handling).

### Structured content inside a block

A block's markdown field holds prose. Give its cards, buttons or callouts their own fields or a nested array, rendered by sub-components, not snippets in that field. **Why:** the block's data already has that structure, so nested inputs give editors real fields and a live re-render, where a snippet shows as a card.

### CSS class overrides between blocks

Templates often pass CSS class overrides to visually join adjacent blocks, such as removing the top padding of the block below a header. Don't expose `classes` as a CMS field. **Why:** raw class strings are implementation details editors can't use safely.

Accept minor visual diffs (around 3–5%) in adjacent block spacing. If the spacing matters, give the component an editor-friendly prop such as `compact: true` (a boolean) and handle the classes inside it.

## Common mistakes

| Excuse                                  | Reality                                                                                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| "I'll call the homepage file `home.md`" | Use the SSG's index file, which CloudCannon resolves to `/`; `home.md` resolves to `/home/`, so the Visual Editor opens the wrong URL.            |
| "I'll route another file to `/`"        | Custom routes and redirects separate the built URL from the URL the Visual Editor opens; the index file is the only mechanism the editor follows. |
