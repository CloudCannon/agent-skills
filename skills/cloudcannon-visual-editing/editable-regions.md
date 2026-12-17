# Editable Regions — Overview

Reference for `@cloudcannon/editable-regions` (0.0.x) — the client-side system that makes DOM elements interactive inside CloudCannon's Visual Editor. This file owns the region types and the attribute reference. The patterns that use them are in [visual-editing-reference.md](visual-editing-reference.md); the JavaScript API, lifecycle traces, and internals are in [editable-regions-internals.md](editable-regions-internals.md). SSG-specific integration lives in that SSG's directory — Astro's is [astro/visual-editing.md](astro/visual-editing.md).

## Region Types

### Primitive vs component regions

| Kind          | Types                                            | Behaviour                                                                                                         | Use when                                                                                                                    |
| ------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Primitive** | `text`, `image`, `array`, `array-item`, `source` | Updates its own slice of the live DOM directly. No registered renderer needed.                                    | Inline on-canvas editing of a single value or list.                                                                         |
| **Component** | `component`, `snippet` (extends component)       | Re-renders from structured data so the whole template slice stays in sync — text, images, styles, derived markup. | The section has conditional elements, style/class bindings, or computed content. Nest primitives inside for inline editing. |

**Precedence:** a primitive that binds a `data-prop` to a subtree wins for that subtree's live value — updates follow frontmatter through the region and override any component-level transform. With no primitive on that markup, the component re-render owns value derivation. Typical split: an `array` region for CRUD plus nested `text`/`image` primitives on the fields you want on-canvas.

For when to wrap a section in a component, see [visual-editing-reference.md § Golden rule](visual-editing-reference.md#golden-rule--computed-content-needs-a-component-wrapper). When in doubt, prefer a component: the cost is one registration call plus a wrapper element, and every data-driven change then live-updates.

### EditableText

On-canvas text editor (ProseMirror-based). The `data-type` attribute selects the editing mode:

- `data-type="span"` — plain text, no formatting toolbar
- `data-type="text"` — paragraph-level rich text (bold, links, superscript)
- `data-type="block"` — multi-paragraph rich text (lists, quote blocks, headings)

When `data-type` is omitted, CloudCannon defaults to `block`/`text` for Source Editable Regions, `data-prop="@content"`, or Rich Text Inputs, and `span` for everything else.

### EditableImage

Image editing via CloudCannon's data panel. The region **host** is either (1) an `<img>` with `data-editable="image"` and path attributes on that same element, or (2) a non-`img` host (`<editable-image>`, `<div data-editable="image">`, layout wrapper, etc.) that contains a descendant `<img>`. The resolved `<img>` is what gets live `src` / `alt` / `title` updates — each facet can be bound independently via `data-prop-src`, `data-prop-alt`, `data-prop-title`, or together via `data-prop` (for object image fields whose only keys are `src`/`alt`/`title`).

### EditableComponent

Re-renders a component when its data changes so the rendered slice updates holistically from that data. Requires a renderer the SSG’s `@cloudcannon/editable-regions` integration can find for the `data-component` key. How it finds one is SSG-specific: Astro, Next.js, Nuxt and SvelteKit register each component explicitly (`registerAstroComponent`, `registerReactComponent`, `registerVueComponent`, `registerSvelteComponent`); Hugo resolves the key as a partial path, and Eleventy as a Liquid include path, with no registration step. An SSG whose templates the integration can't render has no component regions at all — see [visual-editing-reference.md § SSGs without component support](visual-editing-reference.md#ssgs-without-component-support). These docs call a component the integration can render a **registered component**, whichever way it got there. Diffs new HTML into the live DOM rather than replacing wholesale, preserving focused editors and live state.

### EditableArray & EditableArrayItem

On the page, manages ordered lists with full CRUD (add, remove, reorder) and drag-and-drop. Array items on their own don't re-render contents — adding `data-component` to an array item element enables component re-rendering alongside the CRUD controls. For complex arrays, the array wrapper needs `data-component-key` and optionally `data-id-key` to declare which data fields identify each item’s type and stable identity (see [Complex array attributes](#complex-array-attributes-wrapper-vs-item)). Use `<editable-array-item>` when no suitable HTML container exists.

### EditableSource

Edits raw HTML source files rather than frontmatter. Uses `data-path` (file path) and `data-key` (unique identifier) instead of `data-prop`. Reads/writes the full source file via the CloudCannon file API.

### EditableSnippet

Extends `EditableComponent` for editing snippets within rich text content. Manages its own data locally and dispatches `snippet-change` events.

---

## Quick Attribute Reference

| Attribute                 | Values                                                        | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-editable`           | `text`, `image`, `array`, `array-item`, `component`, `source` | Declares the region type                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `data-prop`               | Path string                                                   | Data path for the editable value — full grammar in [visual-editing-reference.md § Data-prop paths](visual-editing-reference.md#data-prop-paths--pick-one). `@content` is the reserved token for the file's markdown body — frontmatter is reached via normal field paths, so the body has no path other than `@content`                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `data-prop-*`             | Path string                                                   | Per-attribute binding: the suffix after `data-prop-` names the attribute or logical field being edited; path-string rules match `data-prop`. On **image** regions the usual cases are `data-prop-src`, `data-prop-alt`, and `data-prop-title`. The same pattern applies elsewhere where the visual editor supports binding that attribute for the region type — it is not limited to images, but not every attribute is available on every region. The suffix is lowercased and a hyphen before a letter is dropped (`data-prop-imagePath` and `data-prop-image-path` both give `imagepath`), so a camelCase prop can't be fed this way — use lowercase or snake_case names (`data-prop-image_path`). The same applies to `data-literal-*`. |
| `data-type`               | `span`, `text`, `block`                                       | Text editor mode. `span` = plain text (no toolbar); `text` = paragraph-level rich text (bold, links, superscript); `block` = multi-paragraph rich text (lists, quotes, headings). Omitted → `block`/`text` for Source regions, `@content`, and Rich Text Inputs; `span` otherwise                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `data-component`          | Component key                                                 | Component identifier for re-rendering lookup. On an **array wrapper**, the component for any item that has no `data-component` of its own and no value under `data-component-key` — see [Complex array attributes](#complex-array-attributes-wrapper-vs-item)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `data-direction`          | `row`, `column`, `row-reverse`, `column-reverse`              | On the **array wrapper**: the direction items are laid out in, so item controls and drag-and-drop point the right way. Inferred from `flex-direction` only when the wrapper is `display: flex`; otherwise `column`. Set `data-direction="row"` on grid and inline-block rows                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `data-literal-*`          | Literal value                                                 | Passes a literal value to the region under the suffix's name, instead of a path. Values that parse as JSON are passed as structured values, the rest as strings. Use lowercase names. A caller passes extra props to a re-rendered component this way → [Component prop contract](visual-editing-reference.md#component-prop-contract)                                                                                                                                                                                                                                                                                                                                                                                                      |
| `data-id-key`             | Key name                                                      | On the **array wrapper**: which data field uniquely identifies each item. Defaults to `data-component-key` value when omitted (Dec 2025)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `data-component-key`      | Key name                                                      | On the **array wrapper**: which data field identifies the component type for each item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `data-id`                 | ID value                                                      | On each **array item**: the resolved identity value for this specific item. Defaults to `data-component` when omitted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `data-path`               | File path                                                     | Source file path (for `EditableSource`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `data-key`                | Unique key                                                    | Identifier within a source file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `data-defer-mount`        | _(presence)_                                                  | Lazy initialization — editor mounts on first click                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `data-cloudcannon-ignore` | _(presence)_                                                  | Exclude element from scanning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Use `data-prop-*`** when the main `data-prop` value would be the wrong shape (string path for `src` while `alt` lives in another field) or when only one facet of a composite value should be wired to data.
**Use `data-prop`** when the stored value is already one object the editor understands.

### Complex array attributes (wrapper vs item)

These attributes wire **complex** arrays (e.g. page builders) so the Visual Editor can add, reorder, and re-render rows. They are SSG-agnostic; only the registration API differs by stack.

- **`data-component-key`** (on the **array wrapper**): Name of the field **in each array item’s data object** whose value selects **which client-rendered component** handles that row (e.g. `_type` → `hero`). The editor uses it when the array is empty or when inserting a new row.
- **`data-id-key`** (on the **array wrapper**): Name of the field used as a **stable identity** for matching DOM nodes to data items across reorder/add/remove. Often the same field as `data-component-key`; when omitted, it defaults to the same value as `data-component-key` (Dec 2025).
- **`data-component`** (on each **array item**): The **resolved** component key for that row. It must match the key your SSG’s integration resolves (Astro: `registerAstroComponent('hero', Hero)` → `data-component="hero"`; Hugo: `data-component="blocks/hero"` → `layouts/partials/blocks/hero.html`; Eleventy: `data-component="blocks/hero"` → `_includes/blocks/hero.liquid`; Next.js: `registerReactComponent('hero', HeroBlock)` → `data-component="hero"`; Nuxt: `registerVueComponent('hero', HeroBlock)` → `data-component="hero"`; SvelteKit: `registerSvelteComponent('hero', HeroBlock)` → `data-component="hero"`).
- **`data-id`** (on each **array item**): The **resolved** stable id for that row, taken from the field named by `data-id-key`. When omitted, it defaults to the same value as `data-component` (Dec 2025).
- **`data-component`** (on the **array wrapper**): The component for any item without its own `data-component` and without a value under `data-component-key`. A uniform list whose items are all one component needs only this — new items render through it, with no `<template>`.

CloudCannon uses **`data-id` / `data-id-key`**, not a separate `data-component-id` attribute.

For when to add HTML `<template>` children on the array wrapper versus relying on component registration, see [visual-editing-reference.md § When HTML `<template>` blueprints are needed](visual-editing-reference.md#when-html-template-blueprints-are-needed).

### Selectors provided by the runtime

`data-prop` paths are in [visual-editing-reference.md § Data-prop paths](visual-editing-reference.md#data-prop-paths--pick-one). These references and special props also resolve:

| Selector                 | Resolves to                                                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@collections[<key>]`    | A whole collection, usable as an array region's value. **Warning:** removing an item from that array region deletes the collection file, so editors can delete entries from a listing |
| `@file[<path>].@content` | Another file's markdown body                                                                                                                                                          |
| `@length`                | Inside an array region: the item count                                                                                                                                                |
| `@index`                 | Inside an array item: the item's position                                                                                                                                             |

### Value types per region

A region shows an error card when its resolved value has the wrong type. Match the stored value to the region:

| Region                       | Accepts                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `text`                       | A string, or `null`                                                                                                      |
| `array`                      | An array, `null`, or a collection or dataset object from the API                                                         |
| `image` with `data-prop`     | An object whose only keys are `src`, `alt` and `title`, each a string or `null`; or `null`, which opens no editing panel |
| `image` with `data-prop-src` | A string path, or `null`                                                                                                 |

A key missing from the data reaches the region as `undefined`, not `null`, and text and image regions show an error card for it. Give the key an explicit `null`, or guard the element.

**MUST:** quote YAML numbers that a text region displays (`count: "40"`, not `count: 40`), and pin the input with `_inputs.<key>.type: text`.
**Why:** a bare YAML number reaches the region as a number, which a text region rejects. The pinned input type keeps the sidebar from saving it back as a number.

### Custom Element Equivalents

| Custom Element          | Equivalent                         |
| ----------------------- | ---------------------------------- |
| `<editable-text>`       | `<span data-editable="text">`      |
| `<editable-image>`      | `<div data-editable="image">`      |
| `<editable-component>`  | `<div data-editable="component">`  |
| `<editable-array-item>` | `<div data-editable="array-item">` |
| `<editable-source>`     | `<div data-editable="source">`     |

Both forms produce identical behaviour. Custom elements self-hydrate via `connectedCallback`.

| Host                                                        | Preferred form                                                                                  |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Wrapper-only (markup whose only job is to carry the region) | Custom element (`<editable-text>`, `<editable-image>`) — less likely to collide with layout CSS |
| Semantic or layout element (`<h1>`, `<p>`, `<section>`)     | Keep `data-editable` on the semantic element                                                    |
| Stylesheet or third-party targets `span`/`div`              | Explicit `<span data-editable="...">` / `<div data-editable="...">`                             |

---

## Rich text region contents are editor-owned

A rich text region — `source`, or `text` with `data-type="text"`/`"block"` — has its contents parsed into CloudCannon's editor schema and re-serialized on save. That schema covers block structure and inline marks (`<strong>`, `<a>`, `<code>`), but **not arbitrary attributes**. An attribute on markup _inside_ a region can't survive the round-trip, so CloudCannon flags that markup as uneditable rather than silently dropping it — the region still saves, but the editor can't touch that element.

Attributes on the region **host** are untouched: the host is the region boundary, not its content, so CloudCannon only rewrites what's between its tags.

So anything needing a stable per-element attribute — an analytics hook, a test id, a translation key — belongs on the region host, or on a component that renders the markup. Not inside the region. Stability points the same way even where an attribute would survive: editors reshape a region's inner DOM freely (splitting paragraphs, adding lists, reordering blocks), so an element you tagged may not exist after the next edit. Treat the region as the smallest addressable unit.

A class editors choose per element — a red `h2`, a lead paragraph — is an editor style. Define it as an `element.class` rule in the stylesheet the region's `styles` option points at, and editors apply it from the Styles dropdown. In Markdown content, check a styled element survives a save and renders on the built page before relying on it.

A snippet can teach the editor to round-trip custom markup, and is the right tool when the markup is genuinely content the editor should manage. It's the wrong tool for developer plumbing: the attribute becomes an editor-facing form field that can be duplicated into a collision, and the prose turns into a snippet card instead of inline WYSIWYG. Prefer hoisting the attribute out of the region.

Astro-specific patterns (slots, links, templates) are in [astro/visual-editing-reference.md](astro/visual-editing-reference.md).
