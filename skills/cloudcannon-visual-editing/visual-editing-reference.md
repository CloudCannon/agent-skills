# Visual Editing Reference

Pattern reference for editable region types, data paths, component re-rendering, and edge cases. Read this doc on demand when a checklist item links here — don't read it front to back.

Everything here is SSG-agnostic. For the region types, the full attribute table, and the custom-element equivalents, see [editable-regions.md](editable-regions.md). For the JavaScript API, see [editable-regions-internals.md](editable-regions-internals.md). For what differs in one stack, see that SSG's `visual-editing-reference.md` — [Astro](astro/visual-editing-reference.md), [Hugo](hugo/visual-editing-reference.md), [Eleventy](eleventy/visual-editing-reference.md), [Next.js](nextjs/visual-editing-reference.md). For React, Vue and Svelte components, see [§ React, Vue and Svelte components](#react-vue-and-svelte-components).

## Quick rules — read before adding regions

1. **Golden rule** — computed content needs an `<editable-component>` wrapper: [§Golden rule](#golden-rule--computed-content-needs-a-component-wrapper)
2. **Standalone wrapper placement** — `<editable-component>` at the call site, not self-marking on the section root: [§Registration placement](#where-does-the-registration-go--component-root-or-call-site)
3. **Frontmatter co-location** — one object key per registered component; no scattered root fields: [§Nested frontmatter](#scattered-fields-feeding-a-registered-component--nest-the-frontmatter)
4. **Editable-region completeness** — every `data-editable` region needs a matching `_inputs` entry.
5. **Shared-data handling** — `@data[key]` prop path, not `data-editable="source"`: [§Shared-data table](#shared-data--computed-content-handling)

## Golden rule — computed content needs a component wrapper

If a field contributes to rendering and the rendering involves any trigger below, extract the section into a registered component and wrap with `<editable-component data-component="<name>" data-prop="<prefix>">`. Primitive `data-editable="text"` updates DOM text only — it cannot re-run an expression.

| Trigger                              | Why a primitive fails                     |
| ------------------------------------ | ----------------------------------------- |
| Conditional / ternary text           | Primitive swaps text, not the branch      |
| Data-file lookup                     | Lookup runs at build; never re-resolves   |
| Icon / asset-path index              | Text swap leaves the looked-up path stale |
| Computed class binding               | Text swap doesn't change classes          |
| Templated HTML from a derived string | Text swap doesn't re-run the renderer     |

The trigger list is the same in every stack; only the syntax that produces the computation differs. See your SSG's reference for its own expression forms.

### Where does the registration go — component root or call site?

| Component is rendered…        | Emit registration as                                                                                                                        | Why                                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Inside a page-builder array   | `data-component` on the `data-editable="array-item"` host that wraps the component; the component root stays plain markup                   | The array-item host provides the parent editable that listener setup needs — see [Page builder blocks](#page-builder-blocks) |
| Directly from a page template | `<editable-component data-component="<name>" data-prop="<key>">…</editable-component>` **at the call site**, component root as plain markup | No array-item ancestor exists; without the wrapper, sidebar-only changes (switches, dropdowns) don't propagate to re-render  |

**MUST NOT** self-mark a standalone component on its own root element. Sidebar boolean toggles then fail to update live, because there is no array-item ancestor to anchor the region.

**MUST NOT** swap `data-prop` dynamically to follow a boolean branch:

```html
<!-- WRONG: a computed data-prop can't toggle a class-list branch -->
<span data-editable="text" data-prop="{inStock ? 'inStockLabel' : 'outOfStockLabel'}">…</span>
```

Render two complete branches instead, each with its own static `data-prop`.

## Editable type — pick one

| Field shape                                 | Editable type                                            | Section                                                                           |
| ------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Single string/text (frontmatter or body)    | `data-editable="text"` or `<editable-text>`              | [Text editing](#text-editing)                                                     |
| Single image                                | `data-editable="image"` / `<editable-image>`             | [Image editing](#image-editing)                                                   |
| Array of items (uniform)                    | `data-editable="array"` + `array-item` children          | [Array editing](#array-editing)                                                   |
| Page builder (heterogeneous blocks)         | `array` + per-item `data-component` + CRUD               | [Page builder blocks](#page-builder-blocks)                                       |
| Conditional/computed output, style bindings | Register the component; wrap with `<editable-component>` | [When to use a component editable region](#when-to-use-data-editablecomponent)    |
| Hardcoded string in a template              | `data-editable="source"` on a one-off page               | [Source editables for hardcoded content](#source-editables-for-hardcoded-content) |

Components that fetch, submit forms, or load third-party scripts need an editor-mode branch rather than a region type — see [Detecting the editor and skipping build-only logic](#detecting-the-editor-and-skipping-build-only-logic) and, for React, Vue and Svelte, [§ React, Vue and Svelte components](#react-vue-and-svelte-components).

## Data-prop paths — pick one

`data-prop` paths resolve against the file being edited, not against the template's local variables. This is the grammar.

| Context                                | Syntax                    | Example                                             | Where it works                                                                                                                                                                 |
| -------------------------------------- | ------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Same file, frontmatter                 | Relative key              | `data-prop="title"`, `data-prop="banner.title"`     | Default case.                                                                                                                                                                  |
| Same file, markdown body               | `@content`                | `data-prop="@content"`                              | Blog bodies, rich-text body regions. Opens the content editor (`_editables.content`); no `data-type` needed.                                                                   |
| Shared data file (via `data_config`)   | `@data[key].path`         | `data-prop="@data[call-to-action].title"`           | Reusable CTAs, testimonials. Key matches `data_config` entry.                                                                                                                  |
| Another content file by path           | `@file[/repo/path].field` | `data-prop="@file[/src/content/team/jane.md].name"` | Cross-collection items on a listing page. The path is from the repository root, with a leading `/` and the file extension; for a site in a subfolder, it includes that folder. |
| Inside an `array-item`                 | Relative (scope = item)   | `data-prop="title"` resolves to `items.N.title`     | Array children. Do NOT repeat the array's `@data[...]` prefix — see [Arrays inside data files](#arrays-inside-data-files).                                                     |
| A specific array item, no array region | Numeric dot segment       | `data-prop="@data[footer].sections.0.title"`        | Fields of an array whose container can't be an array region. Inline editing, no add/remove/reorder.                                                                            |
| Pass-through scope                     | Empty string              | `data-prop=""`                                      | Primitive regions only. Breaks `<editable-component>` (empty string treated as falsy).                                                                                         |

**Paths are dot-separated, and nothing else.** The runtime splits a path on `.` and looks each segment up as a key, so a numeric segment indexes an array (`sections.0.title`). Brackets belong only to the prefix — `@data[key]`, `@collections[key]`, `@file[path]`. **MUST NOT** write `sections[0].title`: it looks up a literal key named `sections[0]`, finds nothing, and the region silently never mounts — no error card, no console warning.

**`data-prop-*` and `data-literal-*` names are lowercased** — name them in lowercase or snake_case → [editable-regions.md § Quick Attribute Reference](editable-regions.md#quick-attribute-reference). Bind camelCase fields with `data-prop` on an object, or rename the field.

## Anti-patterns — MUST NOT

| Anti-pattern                                                                           | What breaks                                                                                      | Fix / see                                                                                         |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Mix array items with non-array siblings under the same `data-editable="array"` wrapper | CloudCannon includes the siblings in the array and CRUD controls attach to the wrong elements    | [Don't mix array items with non-array siblings](#dont-mix-array-items-with-non-array-siblings)    |
| Pass `data-prop=""` (empty string) to `<editable-component>`                           | Web component treats empty string as falsy and silently skips binding                            | [Empty `data-prop` pass-through](#empty-data-prop-pass-through)                                   |
| Omit `data-component` on nested sub-arrays inside a registered component               | The parent component doesn't re-render when editors change sub-array items                       | [Sub-arrays within widget components](#sub-arrays-within-widget-components)                       |
| Hardcode section titles / buttons inside child components                              | Text isn't editable; editors have nowhere to change it                                           | [Section titles and buttons in child components](#section-titles-and-buttons-in-child-components) |
| Attach `data-editable` directly to a third-party component's output                    | The third-party component's rendered HTML may not accept `data-*` attributes where you need them | [Third-party component fields](#third-party-component-fields)                                     |
| Use build-time cross-collection lookups with a static child component                  | Sidebar changes don't trigger a re-render                                                        | [Component editables backed by data files](#component-editables-backed-by-data-files)             |
| Repeat the parent's `@data[...]` prefix on descendants                                 | Path resolves incorrectly                                                                        | [Arrays inside data files](#arrays-inside-data-files)                                             |
| Bracket-index a path (`columns[0].heading`)                                            | Never resolves — the region silently doesn't mount                                               | [Data-prop paths](#data-prop-paths--pick-one)                                                     |
| Use absolute indexed paths on editables inside an `array-item`                         | Path bypasses the item's scope, so edits no longer follow the item when it moves                 | [Arrays inside data files](#arrays-inside-data-files)                                             |

## Empty and missing fields

**Render a text region even when its value is empty.** Text regions accept `null` and stay editable, so editors can click the empty element and type. A guard removes the element the moment the value clears: an editor who clears a heading and pauses loses it, and has to refill it from the sidebar. Hide empty elements on the live site with CSS, and give them a height in the editor:

```css
body:not(.cms-editor-active) .eyebrow.is-empty {
  display: none;
}

.cms-editor-active .eyebrow.is-empty {
  min-height: 1lh;
}
```

Set the class from the value. Templates usually leave whitespace inside the element, so `:empty` doesn't match. Hide the element's wrapper too if it carries spacing.

**Remove an element that still shows when it's empty.** A button, badge or pill keeps its background, border or padding with no text in it, so editors would see something the live site doesn't have. Render it only when its text has a value. Editors bring it back from the sidebar.

To decide, picture the element with no text: if nothing is visible, keep it. If a shape is left, remove it.

For buttons editors add and remove often, use an array, so they can do it on the page.

**Guard any other text region only where its key can be missing.** A missing key reaches the region as `undefined`, which errors ([editable-regions.md § Value types per region](editable-regions.md#value-types-per-region)). Prefer making the key present with an empty default in the structure value ([structures.md § Field completeness rule](../cloudcannon-configuration/structures.md#field-completeness-rule-rule-1)). Guard where that isn't possible, such as a shared component whose data lacks the field on some pages. Guards belong in the component that renders the element, including shared sub-components.

Images and components that throw on an empty value still need a guard; see [Content-sourced objects and arrays are never falsy](#content-sourced-objects-and-arrays-are-never-falsy).

### Shared sub-component editables inside page builders

When a shared component renders title/subtitle/tagline for many widgets, adding `data-editable` attributes there is correct — inside a page builder block, editables are scoped to the parent registered component, so `data-prop="title"` resolves to `content_blocks[n].title`.

**Prop alignment pitfall:** if the parent widget passes data through the shared component with a fallback (e.g. `subtitle` falling back to `description`), the editable targets the prop name (`subtitle`), not the fallback source (`description`). Content files must populate the field the editable targets — otherwise the editable binds to null while the visible text comes from the fallback field.

### Content-sourced objects and arrays are never falsy

Content YAML objects with all-null inner fields and empty arrays are truthy in JavaScript. Test meaningful inner fields (`image?.src`) and array length (`actions?.length`). Array containers still render when the list is empty — see [Array editing](#array-editing).

**MUST** guard every image render with `image?.src &&`, not `image &&`, including in components that already have a default. **Why:** on re-render the Visual Editor passes empty image objects (`{ src: null, alt: null }`) through intact, even where the build path stripped or defaulted them, and image components throw on the missing `src`/`alt`. Build-only checks never exercise this path.

See [structures.md § Guarding empty objects and arrays](../cloudcannon-configuration/structures.md#guarding-empty-objects-and-arrays-in-components) for the full pattern with examples.

Components that accept both a string and a structured object for the same slot need the string branch preserved when guards are tightened. See your SSG's reference for its own dual-shape idiom.

The examples here are JavaScript. Hugo's idioms (`with`, `isset`, `path.Ext`) are in [hugo/visual-editing-reference.md § Nil safety](hugo/visual-editing-reference.md#nil-safety).

## Text editing

**Where to put text regions:**

- **Semantic or layout element** — when an existing element is the natural host (`<h1>`, `<p>`, `<li>`), add `data-editable="text"` and `data-prop="<path>"` to it directly.
- **Wrapper-only** — when extra markup exists only to host editable text, prefer `<editable-text>` over `<span data-editable="text">`: same behaviour, clearer intent, fewer clashes with generic `span` rules. See [editable-regions.md § Custom Element Equivalents](editable-regions.md#custom-element-equivalents).
- **Stay primitive when needed** — keep `<span data-editable="text">` when CSS or legacy markup already targets `span`.

For block-level rich text (paragraphs, headings, lists) in a frontmatter field, add `data-type="block"`. The `@content` path targets the file's markdown body, not frontmatter, and always opens the content editor (`_editables.content`), so it needs no `data-type`:

```html
<div class="content" data-editable="text" data-prop="@content">…</div>
```

An `@content` region mounts its editor as the page loads, and the editor's own rendering of the markdown replaces the site's. When the site's renderer adds output the editor doesn't:

1. Match the editor's rendering with CSS where you can — heading anchors, code block styling. The editor's code blocks have no highlighting, so give them the site's code background and text colours.
2. Use [snippets](../cloudcannon-snippets/SKILL.md) for markdown extension syntax.

**Choosing `data-type` for HTML-rendered fields.** This applies to any field rendered as HTML, whether inserted directly or produced by a markdown parser. Keep the original element and don't add `data-type` unless there's a reason to. Two signals that `data-type="block"` is needed:

1. **The field's input config allows block-level content.** The CloudCannon input configuration (`_inputs` in `cloudcannon.config.yml` or schema files) is the source of truth for what a field accepts. If the input config permits block-level options (lists, headings), the on-page text editable needs `data-type="block"` to match — otherwise a user adds a list via the sidebar and the on-page editable can't handle it.
2. **The existing content already contains block-level HTML.** If the field already contains `<ul>`, `<ol>`, `<h*>` or similar, add `data-type="block"`, and give the field a `markdown` or `html` input with block-level `options`. A region on a field with no rich text input saves HTML into what the sidebar shows as a plain text field — see [configuration-gotchas.md § Set region toolbars on the input](../cloudcannon-configuration/configuration-gotchas.md#set-region-toolbars-on-the-input-not-in-_editablestext-or-block).

**MUST host block content on an element that can hold it.** `<p>` cannot nest block elements — browsers auto-close the `<p>` before any `<ul>`/`<ol>`/`<h*>`, breaking the DOM and the editable region. Change to an element that can hold block content, e.g. `<div>`.

Also watch for content working around element limitations — `<br>` tags inside a `<p>` faking a list, or repeated inline markup mimicking separate blocks. That signals the element is semantically wrong. Refactor the element to match what the content represents.

**A rich text region saves in its input's format.** A `data-type="text"` or `"block"` region on a `markdown` input saves markdown; on an `html` input it saves HTML. Pick the input from how the template outputs the field — see [configuration-gotchas.md § Choose text, markdown or html inputs](../cloudcannon-configuration/configuration-gotchas.md#choose-text-markdown-or-html-inputs-from-how-the-template-renders-the-field). A field the template outputs as escaped plain text needs a `span` region, which is the default on a `text` or `textarea` input. Keep `data-type` and the input type in agreement — a rich text input over a `span` region, or a plain `text` input over a `block` region, lets one side save what the other can't show. Each SSG's reference gives its syntax for each kind of output.

**Regions inside interactive elements:**

| Host                                        | What happens                                                                                                                      | Fix                                                                                                                                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A text region on a `<summary>`              | The text is editable, but clicking it no longer toggles the `<details>`, so its contents are sidebar-only                         | Render `<details open>` in editor mode: in a re-rendered component, add `open` under the editor flag; in a page template, an editor-only script that sets `open` on marked `<details>` elements when `window.inEditorMode` is set |
| A text region inside a `<button>`           | Each click into the text also fires the button's click handler (keystrokes don't)                                                 | Guard the click action under `window.inEditorMode`, or keep the region off interactive elements                                                                                                                                   |
| A text region inside an `<a>`               | The text region cancels clicks on itself, so clicking the text edits it and only clicks elsewhere in the link follow it           | Keep the region; nothing to add                                                                                                                                                                                                   |
| A region in a closed accordion or tab panel | The panel's regions are hidden, so they can't be clicked; a transparent toggle input over the title swallows clicks on its region | Show every panel under `.cms-editor-active`; if a toggle input covers the title, move it off the title under `.cms-editor-active`                                                                                                 |

For the page-template script, check `window.inEditorMode` immediately and again on `DOMContentLoaded` and `load`, and mark the elements with a neutral attribute (`data-open-in-editor`) rather than touching every `<details>`.

**Editable text needs a single concrete host.** A text region must sit on one real DOM element so `data-editable` / `data-prop` (or the custom-element equivalent) has somewhere to live. A template construct that produces no DOM node, or a component with multiple roots, leaves nothing to attach the region to — use one wrapper element as the output. See your SSG's reference for the constructs that hit this.

## Image editing

Put path attributes (`data-prop`, `data-prop-src`, etc.) on the **image region host**. The library resolves the target like this: if the host is an `<img>`, it edits that element; otherwise it uses the first descendant `<img>` inside the host. So you can use **either** a wrapper (`<editable-image>`, `<div data-editable="image">`, or a layout element that already wraps the picture) **or** `data-editable="image"` directly on a plain `<img>`.

When the host exists **only** for editing, prefer `<editable-image>` over `<div data-editable="image">` — equivalent behaviour, see [editable-regions.md § Custom Element Equivalents](editable-regions.md#custom-element-equivalents). Keep `data-editable="image"` on a real layout `<div>` when that element already carries structure or styling.

Where an image component's output is not a plain `<img>` you can annotate directly, the wrapper-plus-child pattern is the reliable choice.

There are two binding modes, depending on the shape of the data:

**String image path** (most common — the field is a plain string like `"/images/hero.jpg"`). Use `data-prop-src` to bind the image `src`, and optionally `data-prop-alt` / `data-prop-title` when alt and title live in separate fields:

```html
<div data-editable="image" data-prop-src="image">
  <img src="/images/hero.jpg" alt="…" />
</div>
```

The same bindings work directly on a plain `<img>` host, which suits hand-authored HTML:

```html
<img data-editable="image" data-prop-src="image" src="/images/hero.jpg" alt="…" />
```

**Object image field** (the field is an object with `src`, `alt` and `title` properties). Use `data-prop` to bind the whole object at once:

```html
<div data-editable="image" data-prop="hero_image">
  <img src="…" alt="…" />
</div>
```

Whole-object binding only works when the object has **no keys other than** `src`, `alt` and `title`. Any extra key (`width`, `caption`, etc.) makes the Visual Editor throw `Image editable region received an unexpected value key "<key>"`. For those objects, bind the facets with dotted paths instead:

```html
<div data-editable="image" data-prop-src="hero_image.src" data-prop-alt="hero_image.alt">
  <img src="…" alt="…" />
</div>
```

**MUST NOT** use `data-prop` on a string field — it expects an object. Most templates store images as plain string paths, so `data-prop-src` is correct in the majority of cases.

When the user clicks the image in the visual editor, CloudCannon opens the image picker and the `<img>` src updates live.

Where optimized images and upload paths are concerned, the rules are stack-specific — see your SSG's reference.

**Known issue — `srcset` on a plain `<img>`.** An image region on an `<img srcset>` keeps showing the old image after a change: the update sets `src`, and only updates `srcset` on `<source>` elements inside a `<picture>`. Strip `srcset` and `sizes` from image-region `<img>` elements in the editor's render, or use `<picture>`.

### Button/link text

For text inside links or buttons, wrap the label in `<editable-text>` (or `<span data-editable="text">` when CSS or existing markup already targets `span`) rather than putting the region on the `<a>` itself:

```html
<a class="btn" href="/contact/">
  <editable-text data-prop="banner.button.label">Get in touch</editable-text>
</a>
```

## Array editing

Wrap the container with `data-editable="array"` and each item with `data-editable="array-item"`. Child editable regions use paths relative to their array item.

Array items get CRUD controls (reorder, add, delete) automatically. Without a registered component renderer, items won't visually re-render after data changes — the user saves and refreshes. Text and image regions within items still work in real time.

**MUST:** render every entry of an array region, in content order.
**Why:** the editor pairs the nth `array-item` with the nth entry, so a filtered, sorted or sliced list sends edits, moves and deletes to the wrong entry. In the editor the region renders one item per entry regardless, so a filtered list shows every entry there, and hand-set item indexes are overwritten.

- **Hide** an entry that shouldn't show with CSS (a class or the `hidden` attribute), rather than filtering it out.
- **Render** an item even when its fields are empty, and treat the fields inside it as in [Empty and missing fields](#empty-and-missing-fields).
- **Move** a separator or other element rendered between items into the item, and let the parent place it (`li + li::before`, or hide the first item's copy).
- **Bind by index** only as a last resort, when filtering is essential, as on a list with filters, sorting or pagination that visitors use: no array region, and each item's fields bound by its original index (`@data[footer].sections.3.title`). With no array region there are no on-page add, remove and reorder controls; editors use the sidebar for those. Computed fields re-render only when a registered component wraps the whole list, bound to the whole array. This applies to a frontmatter or data-file array; a listing of collection entries binds each card with [`@file`](#listing-page-editables-with-file) instead.

**Choosing where the component boundary goes.** When conditional elements, style bindings, or computed content need live updates, a registered component is needed **somewhere**. Default for a uniform list: wrap the **parent** that owns the whole array in `<editable-component>`, one registration for the section. Alternative: put `data-component` on **each** `array-item` and register each item type separately — the [page builder](#page-builder-blocks) pattern. Parent and per-item boundaries can be combined when the layout needs it. Start with the parent wrap; reach for per-item when item types differ or each row should own its re-render scope.

**MUST nest text and image editables inside array items.** Without them, array items get CRUD controls only — no inline text editing, no live image picking. This applies universally, not just where component re-rendering is unavailable: text and image regions handle their own DOM updates independently of the component system. Every array item should have nested editables on its title, description and image fields at minimum.

**Image-only items.** When each image is the whole item, wrap each `<img>` in an `array-item` element made `flex`, or make the `<img>` `block`, so the wrapper adds no line-box gap and the layout doesn't change.

**Use `data-prop=""` for plain string array items.** When items are plain strings rather than objects, `data-prop=""` passes the current scope as the editable value. Without it, CloudCannon errors with "Text editable regions require a 'data-prop' HTML attribute but none was provided".

```html
<ul data-editable="array" data-prop="skills">
  <li data-editable="array-item"><editable-text data-prop="">Design</editable-text></li>
</ul>
```

**Always render the array container.** A template that leaves the container out when the list is empty leaves the editor nowhere to put "Add item". Render the container every time, and hide it outside the editor when it has no items, so the site's output stays the same:

```jsx
// Before: no <ul> when items is empty
{
  items.length > 0 && (
    <ul data-editable="array" data-prop="items">
      …
    </ul>
  );
}

// After: the <ul> is always there, hidden outside the editor when empty
<ul data-editable="array" data-prop="items" hidden={items.length === 0}>
  …
</ul>;
```

```css
.cms-editor-active [data-editable="array"][hidden] {
  display: block;
}
```

Use the container's own `display` (`grid`, `flex`), not `block`. **On Tailwind v4**, write the rule inside `@layer base` with `!important`: preflight sets `display: none !important` on `[hidden]` in that layer, and a layered `!important` beats any unlayered rule.

```css
@layer base {
  .cms-editor-active [data-editable="array"][hidden] {
    display: grid !important;
  }
}
```

**Give an empty array container a box.** When the list is empty the editor puts its "Add item" button inside the container, which may have no height or width. Add editor-only CSS (under `.cms-editor-active`) with enough `min-height` and `min-width` for the button. On a site that ships precompiled utility CSS (Tailwind), a class the site doesn't already use isn't in the stylesheet — put this CSS in the site's own custom CSS file rather than adding utility classes.

### When HTML `<template>` blueprints are needed

The runtime can create a new array row from three sources, tried in order: the in-flight update DOM, `<template>` children on the wrapper, then registered component rendering. Use this table to decide whether to author a `<template>`:

| Array type                                           | Per-item `data-component` + all types registered? | Can be empty at build time? | `<template>` needed?                                                                                            |
| ---------------------------------------------------- | ------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Page builder**                                     | Yes                                               | Yes                         | **No** — the component pipeline handles it                                                                      |
| **Uniform primitive list**                           | No                                                | Yes                         | **Yes** — one `<template>` so "Add item" has structure                                                          |
| **Uniform primitive list**                           | No                                                | No (always has items)       | **Optional** — the runtime can clone the first item                                                             |
| **Heterogeneous rows without per-item registration** | No                                                | Varies                      | **Yes** — one `<template>` per variant with `data-id` matching, paired with CloudCannon structures              |
| **Uniform list, each item one component**            | Wrapper `data-component` names it                 | Yes                         | **No** — new items render through the wrapper's component                                                       |
| **Sub-array inside a re-rendered block**             | The parent block is registered                    | Yes                         | **No** — if the block keeps the empty container when rendered for the editor, its re-render adds the first item |

When you author a `<template>`, mirror the live item's HTML: same editable attributes, empty content. Include **all** region types used in the row — text, image, nested arrays. For **image** regions include an `<img>` the editor can target, either as the host or wrapped, matching the live item. Nested arrays inside a template row can include their own nested `<template>` elements.

Blueprint rules:

- **Use** `:nth-of-type` rather than `:first-child`, `:nth-child` or `:last-child` on the items. A `<template>` is a real child element and shifts positional selectors, including Tailwind 4's `space-y-*` and `divide-*` (`:not(:last-child)`). On Tailwind 4, where the site's classes can't change, put the blueprint before the items.
- **Leave** `src` off a blueprint `<img>`, so the page doesn't request an empty or placeholder image.
- **Keep** each blueprint single-root: one element, which becomes the new item.
- **MUST NOT** set `data-editable="array-item"` on the `<template>` itself. The runtime marks the item it creates.

See the [CloudCannon complex array documentation](https://cloudcannon.com/documentation/developer-guides/set-up-visual-editing/visually-edit-complex-arrays-and-page-building/) for the canonical reference.

### Arrays inside data files

When the array lives inside a shared data file, the path on the **parent** array editable is the only place the `@data[key]` prefix appears. Child editables inside each `data-editable="array-item"` use **relative paths** — the same rule as frontmatter-backed arrays. The library uses the array-item context to resolve, so a child needs only its relative key. An absolute path from inside an item (`@data[footer].columns.0.heading`) bypasses that context and stops following the item when it is reordered; the bracketed form (`columns[0]`) never resolves at all.

```html
<!-- DO: data-file array, relative paths inside items -->
<div data-editable="array" data-prop="@data[footer].columns">
  <div data-editable="array-item">
    <h3 data-editable="text" data-prop="heading">Company</h3>
    <ul data-editable="array" data-prop="links">
      <li data-editable="array-item"><editable-text data-prop="label">About</editable-text></li>
    </ul>
  </div>
</div>
```

Nested data-file arrays follow the same rule: the inner array uses its relative key (`links`) and items inside it use relative keys (`label`, `href`). The `@data[...]` prefix never repeats once you are inside an array item — relative paths chain naturally through nested levels.

### Don't mix array items with non-array siblings

A `data-editable="array"` wrapper treats every direct child as an `array-item` — including children that aren't part of the array. Putting a static element (a logo column, a summary block, a "see all" link) as a sibling of the mapped output inside the same array wrapper breaks the array context: the static child has no matching index, and the runtime errors trying to resolve it.

Give the array its own wrapper, with the static element outside it. Where a wrapper would break the layout — a CSS grid needs the static column and the items as siblings — skip the array region and bind each item's fields by index (`@data[footer].sections.0.title`). Editors keep text editing but lose on-page add, remove and reorder; see [§ Array editing](#array-editing).

```html
<!-- RIGHT -->
<div class="grid grid-cols-4">
  <div class="contents" data-editable="array" data-prop="@data[footer].columns">
    <div data-editable="array-item">…</div>
  </div>
  <div><!-- static logo + tagline --></div>
</div>
```

`display: contents` (`class="contents"`) is the right tool for an **array wrapper**: it keeps the grid or flex layout intact when you add a wrapper for array purity. It doesn't rescue child combinators: `.row > *` still stops matching the items, because the DOM parent is now the wrapper. When the stylesheet relies on one, use the bind-by-index fallback above instead. **MUST NOT** use it on `array-item` elements or image hosts. **Why:** the editor draws its hover outline, item controls and drag/drop position from the element's own box, and `display: contents` removes that box, so move/delete controls vanish on items and images lose their outline and controls.

## Page builder blocks

Each block needs **three layers**: (1) the array wrapper, (2) array items with component behaviour, (3) nested editables. The common omission is adding the array wrapper but missing the component layer or the nested editables.

**Array items and components are two separate behaviours:**

- `data-editable="array-item"` gives **CRUD controls** — add, remove, reorder, drag-and-drop.
- `data-component` enables **component re-rendering** — nested content re-renders when data changes.

Page builder blocks need **both** on the same element. Without `data-component`, the block's contents won't live-update when the editor changes data via the sidebar. Without `data-editable="array-item"`, there are no CRUD controls.

**The array-item host sits outside the component; the component root stays plain.** Put both attributes on an element the loop over the blocks renders around each component, such as an `<li>` or `<section>` it already emits. When the loop renders the component with no element of its own, wrap each one in the `<editable-array-item>` web component — and check the stylesheet first, see [§ Wrapper elements](#wrapper-elements-change-the-formatting-context):

```html
<editable-array-item data-component="hero" data-id="hero">…</editable-array-item>
```

**Why:** if the component's output _also_ starts with a `data-editable="array-item"` element, you get double nesting — `array > array-item > array-item` — and the inner array-item can't find an `array` parent, throwing "Array item editable regions must be nested inside an array editable region."

`<editable-component>` is for **standalone** component regions that are not inside an array.

**`data-component-key` / `data-id-key` on the array wrapper** tell CloudCannon which data field identifies the component type and the stable identity of each item. They are needed because when the array is empty there are no child elements to read, and CloudCannon still needs to know which field to consult. `data-component` / `data-id` on each child are the resolved runtime values. The key name is arbitrary. `data-id-key` and `data-id` **default** to the `data-component-key` and `data-component` values, so when the identity field and the component field are the same — the common case — both can be omitted. Full attribute semantics are in [editable-regions.md § Complex array attributes](editable-regions.md#complex-array-attributes-wrapper-vs-item).

**Nested editables** inside widget components go on the elements that render editable fields. Paths are relative to the component's data scope (the array item), so `data-prop="title"` resolves to `content_blocks[n].title`.

**Each block type should have its own component file**, owning its section markup and its editable attributes. A dispatcher should be a thin lookup that renders the matching component, never a markup container.

**Every block type must resolve to a renderer**, and the key must match the type value in content exactly — `call_to_action` registers (or names a partial) as `call_to_action`, not `call-to-action`.

**Data-prop mismatch when a parent renames fields.** A shared component carries `data-prop="subtitle"`. A widget passes its own `description` field into that `subtitle` slot. CloudCannon resolves `data-prop="subtitle"` against the block's data, looks for `content_blocks[n].subtitle`, and finds nothing — the block has `description`. Result: a "received a value of type 'undefined'" error. Fix options, one per widget:

1. **Make the shared component's `data-prop` configurable** — accept a prop naming the real data key. Cleanest when several widgets map different fields to the same visual slot.
2. **Standardize the field name** — rename the widget's field to match. Only works when the names are genuinely interchangeable.
3. **Move the editable to the parent** — annotate the widget's own markup instead. Means duplicating the annotation per widget.

Prefer option 1 when the shared component serves three or more widgets with different field mappings; option 2 when there is no semantic distinction between the names.

### Wrapper elements change the formatting context

**MUST:** check the stylesheet before adding an element between a container and its children — an array-item host around a component, or a new wrapper around a rendered body for a `@content` region.
**Why:** the wrapper becomes the flex or grid item in place of the child, and child-combinator, sibling and position rules match the wrapper or nothing.

Before adding the wrapper:

- **Grep** for child combinators on the container (`.row > *`, `.content > p`) and `align-items`/`justify-*` rules — they now match the wrapper, or nothing.
- **Grep** for `:first-child`, `:last-child` and `:nth-child` rules on the children — the wrapper shifts which element they match.
- **Grep** for adjacent- and general-sibling rules between the children (`.hero + .features`, `.section ~ .section`) — with one wrapper per block, the children are no longer siblings. Add a `:has()` copy of each rule that matches through the wrappers, as a separate rule, and keep the original for pages without them: `.hero + .features { … }` and `:has(> .hero) + :has(> .features) > .features { … }`.
- **Grep** for growth on the children (`flex-1`, `flex-grow`, `grid-column` spans) — it now applies inside the wrapper, which doesn't grow.
- **Check** each child for a `display` it only had because its parent was flex or grid (a flex container blockifies its children). Give the child its own `display` rather than styling the wrapper.
- **Give** a body wrapper the parent's class when the theme styles the body through it, and cancel any rule that mustn't now apply twice (margins on both the old parent and the wrapper). Check the class for box rules first (`max-width`, `width`, padding): nested, they apply twice and shrink the body. When it has them, give the wrapper its own class instead, and copy the parent's child-combinator rules (`.content > p`) to it.

## Sub-arrays within widget components

Widget components often contain their own arrays — an `items` list in a Features widget, an `actions` list of buttons in a Hero, a `steps` timeline. These sub-arrays need `data-editable="array"` / `data-editable="array-item"` just like the top-level page builder array. Without them the user can only edit sub-array items through the sidebar modal — no inline CRUD controls.

Sub-array items **don't need `data-component`** — the parent widget already handles re-rendering its whole subtree. The `array-item` attributes only layer on CRUD controls.

On the array container add `data-editable="array"` and `data-prop` naming the array field. On each item add `data-editable="array-item"`. Inside each item add primitive text and image regions on the editable fields.

Because the sub-array lives inside a registered component, `data-prop="items"` resolves relative to the block's data scope — `content_blocks[n].items` — and item paths resolve to `content_blocks[n].items[m].title`.

**Shared UI components:** when a shared component always receives the array under the same prop name, hardcode `data-prop` to it. If different callers use different field names, accept the prop name as a component parameter instead.

**Don't forget sub-arrays.** This is a common omission — agents add the page builder array and the primitives inside widgets but skip internal arrays. Every array rendered by a widget component should get array editables unless the structure is too complex for inline editing.

**Check all variants of shared UI components.** Templates often ship numbered variants of the same component. Adding editables to one variant doesn't cover the others — each must be checked independently. After wiring one up, search for sibling filenames.

**Watch for inline array rendering.** Adding editability to a shared component cascades to every widget that delegates to it, but some widgets render arrays directly in their own template. Those are easy to miss — after wiring up shared components, search for the stack's iteration idiom across widget files.

## Data path patterns — rules

Syntax for each form is in the [Data-prop paths table](#data-prop-paths--pick-one). The rules below apply on top of the syntax.

### Empty `data-prop` pass-through

**MUST NOT** use `data-prop=""` on `<editable-component>` — the component controls UI treats empty string as falsy and won't render the edit button.

**Use it when** the parent's data _is_ the value the child needs, e.g. an `array` editable inside an array-bound component. Without it, `data-prop="plans"` inside a component already scoped to `plans` would resolve to `plans.plans`.

### Non-source editables for hardcoded pages

When a page template has its own rendering logic but reads its data from a content file, editable regions still use **relative paths** — the collection file provides the data context. `_enabled_editors` and `_schema` settings ensure editors see the right fields.

### Cross-collection items on a page

When a page template fetches items from a different collection — team members on an About page, testimonials on a landing page — add `@file` editables so those items are editable inline:

```html
<h3 data-editable="text" data-prop="@file[/src/content/team/jane.md].name">Jane</h3>
```

How the item's identifier maps to a file path depends on the stack's collection loader, and whether the file extension is part of it. Check that before constructing `@file` paths — see your SSG's reference.

### Shared-data / computed-content handling

| Trigger                                                                    | Approach                                                                                                                  | When not to                                                                                                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Value from a shared data file, rendered on multiple pages                  | Use `data-prop="@data[<key>]..."`, with `<key>` registered in `data_config`. Scopes the edit to the data file.            | Don't use `data-editable="source"` (wrong semantics). Don't use a bare frontmatter-relative prop — mutates shared state from the wrong page. |
| Lookup result that doesn't live-update                                     | Read the lookup inside a registered component wrapped in `<editable-component>` so the whole block re-renders.            | Don't put a primitive `data-editable="text"` on the rendered value — the lookup bakes at build time.                                         |
| Computation or expression won't re-run                                     | Wrap the section root with `<editable-component>` at the call site, so expressions re-evaluate on any child-field change. | Don't use a primitive `data-editable` on computed output — it updates DOM text only.                                                         |
| Multiple pages share a data-file value the editor should be able to change | `data-prop="@data[<key>].dotted.path"` routes through `data_config` and is explicitly data-file-scoped.                   | Don't allow inline editing of shared data through page-frontmatter-relative paths.                                                           |

## When to use `data-editable="component"`

For the decision triggers, see [Golden rule](#golden-rule--computed-content-needs-a-component-wrapper).

1. Does the rendering involve a conditional, a lookup against another data file, an icon-path index, or templated HTML from a derived string? → **Yes:** extract into a registered component, wrap with `<editable-component>` at the call site.
2. Is the value a literal text or image pulled straight from a field? → **No component needed:** a primitive is sufficient.
3. Does the section contain both primitive-ok fields and computed fields? → Use the component wrapper anyway — primitive edits still work inside it, and the computed parts re-render.

### Component prop contract

When `<editable-component>` re-renders, it passes the value at `data-prop` to the component as its props. An object-bound region passes that object's fields; an array-bound region passes the array's entries. Destructure the field names directly rather than expecting a named wrapper object. The exact idiom for reading them, and for recovering an array from the passed props, is stack-specific — see your SSG's reference.

**MUST:** make every registered component render correctly from its region's value alone.
**Why:** a re-render passes only the `data-prop` value plus the region host's `data-prop-*` and `data-literal-*` values. Props the caller adds beside the data, and values it computes, are dropped, and an item added in the editor has none of them.

For each prop the call site adds:

- **Pass** it on the region host as `data-literal-<key>`, which arrives as prop `<key>`. Values that parse as JSON arrive as structured values (`data-literal-columns="3"` gives the number `3`). Keys are lowercased, so use lowercase or snake_case prop names.
- **Or default** the prop in the component to the value the call site passes.

### Scattered fields feeding a registered component — nest the frontmatter

**Symptom:** a destructuring error on re-render naming a property the component expects, or the urge to write an empty prop path, a conditional region, or a defensive destructure guard.

All three template-level workarounds are wrong:

- **Unconditional wrapper with an empty prop path** — throws on re-render.
- **Conditional emission of the region** — silently disables computed-content re-render.
- **Defensive destructure** — hides the broken wrapper.

**Reshape the schema instead.** Nest the scattered fields under a single object key matching the component, then point `data-prop` at that key. No template conditionals, no destructure guards.

For a component used at exactly one call site, hardcode the `data-prop` on the wrapper rather than threading a prefix through as a prop.

## Source editables for hardcoded content

Source editables read and write the raw source file directly. They need no content collection and no data file — just a `data-path` naming the source file and a `data-key` identifying the region within it.

### When to use source editables

**Page builder is the default; source editables are the exception.** The numeric signs and the conditions that must all hold before choosing source editables are in [migrate-to-cloudcannon/page-building.md § When to reach for a page builder](../migrate-to-cloudcannon/page-building.md#when-to-reach-for-a-page-builder).

Pick the mechanism by who owns the page's structure:

| Use                      | When                                                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page builder             | Editors need to add, remove or reorder sections, a section appears on other pages, or editors should be able to create more pages like it.            |
| Schema with fixed fields | Several pages share one layout and editors change content but not structure.                                                                          |
| Source editables         | The exception: a one-off page whose structure stays with the developer, where editors change text in place, from short strings to rich-text sections. |

Source editables fit short strings, such as an `<h1>` hero title, and rich-text sections alike — see [Syntax](#syntax) for `data-type`. Before choosing them, weigh the trade-offs:

- Editors can't add, remove or reorder anything.
- The content stays in the template file, so editors and developers edit the same file.
- Source editables suit pages that are mainly rich text, with a few inline elements at most. Components inside one appear as snippets, not rendered components. When the page needs components beyond an occasional styled link, move the content into a content file with a layout and render each component as a component region over frontmatter (a page builder array, say). A page carrying more snippets than standard markdown body content is a sign to refactor.

When refactoring to a content collection would change the rendered HTML in ways the user disallowed, use source editables.

**Editors must still be able to edit visible text.** "Hardcoded so it's developer-only" is not a valid classification; pick a mechanism from the table above.

Shared-UI text such as a footer tagline is not a source-editable candidate — it belongs in a data file.

### Syntax

```html
<h1 data-editable="source" data-path="src/pages/index.html" data-key="hero-title">
  Welcome to My Site
</h1>
```

With no `data-type` the region is inline text. Add `data-type="block"` for multi-paragraph rich text.

### How it works

1. CloudCannon reads the full source file via `CloudCannon.file(path).get()`
2. Finds the editable region by locating the `data-key` attribute in the raw source
3. On edit, splices the new content back into the source at the same location
4. Writes the whole file back via `file.set(content)`

### Limitations

- **Template component syntax inside the region will not survive editing.** The rich text editor parses the region's contents into CloudCannon's editor schema and re-serializes on save, so non-standard markup is lost. Keep source editables on elements whose content is plain HTML. This is the same constraint described in [editable-regions.md § Rich text region contents are editor-owned](editable-regions.md#rich-text-region-contents-are-editor-owned).
- **`data-key` must be unique within the file.** Use descriptive keys like `hero-title`, `hero-description`.
- **`data-path` is relative to the project root**, not to the current file.

## Listing page editables with `@file`

On a listing page, use `@file[/path].field` editables to make each entry editable inline, whether or not the entries have detail pages of their own.

**Path syntax:** `@file` paths must have a leading `/` and are relative to the repository root. `@content` works as the field to address an entry's body.

**`@data` vs `@file` for listing-only content.** When entries never build their own pages and only feed a listing, either keep the `@file[/path]` pattern or consolidate into one structured data file if that stays manageable. If you consolidate, register the file in `data_config` and expose it under Data in the sidebar; `@data[...]` then uses logical keys instead of repo paths. Keep separate files and `@file` when one file would be unwieldy, when you need rich per-entry bodies, or when per-file workflows matter more than the simplification.

**Enabling visual editing for listing pages:** add `visual` to the collection's `_enabled_editors`, and include the listing page in the pages collection glob so editors can open it.

## What to make editable vs. what to leave for the sidebar

| Good for visual editing (inline)                            | Better for sidebar / data editor                |
| ----------------------------------------------------------- | ----------------------------------------------- |
| Page titles, headings, descriptions                         | Navigation menus (nested structures)            |
| Hero/banner content                                         | Social links                                    |
| Images (hero, feature, author avatar)                       | Theme settings (colors, fonts)                  |
| Content body (`@content`)                                   | SEO metadata (`meta_title`, `meta_description`) |
| CTA copy                                                    | Boolean toggles (`draft`, `enable`)             |
| Hardcoded text in page templates                            | URL/link fields                                 |
| Blog metadata visible on the page (author name, date shown) | Taxonomy arrays (categories, tags)              |

**Dates must NOT be text editables.** A text region sets a raw string, which conflicts with a typed date schema. Use the sidebar datetime picker, and add a `comment` on the input so editors know the change appears after saving.

**Computed server-only values** such as reading time can stay in the template as static text — they aren't editable and need no special handling.

## Mark parts editors can't change

Mark each `external` section from the [census](visual-editing.md#external-sections) with a small editor-only note that says where its value is changed. An editor clicking a price or a product grid otherwise gets no response and no explanation.

Build one note component and reuse it:

- Render it inside the section, as a child of the element it describes.
- Hide it by default, and show it only under `.cms-editor-active`, so the hosted copy and production never show it.
- Make the text say where the value is edited ("Prices come from Shopify. Change them in Shopify admin."), or that the shown value is an example.
- On a site whose CloudCannon build is gated on a variable, also render it only on that build, so the live site's HTML doesn't carry it — see [server-features.md](../cloudcannon-configuration/server-features.md).

```css
.editor-note {
  display: none;
}
.cms-editor-active .editor-note {
  display: block;
  position: absolute;
  top: -0.75rem;
  right: -0.75rem;
}
.cms-editor-active :has(> .editor-note) {
  position: relative;
  outline: 1px dashed rgb(124 58 237 / 0.45);
}
```

Use a button with `aria-expanded` to toggle the text, so it opens on click as well as hover. Explain the marker in the [editor README](../cloudcannon-configuration/configuration.md#editor-readme).

## Where does a value belong — frontmatter, structure-value default, or hardcoded?

| Value changes per entry? | Value same across all instances of a type?                                    | Place it in                                                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Yes                      | —                                                                             | Collection schema frontmatter. Use `type: html` plus editor-style CSS for styled inline spans; decompose multi-semantic values into separate fields.         |
| No                       | Yes — shared default for all page-builder instances of this type              | Structure-value `value:` default. See [structures.md § Deriving structures](../cloudcannon-configuration/structures.md#deriving-structures-from-components). |
| No                       | No — pure presentation (class names, SVG paths, layout `<br>` tags, `&nbsp;`) | Hardcoded in the component template; strip from content. No editable region.                                                                                 |

**Styled inline span via editor-style CSS** (preferred for branding and emphasis) — give the input a stylesheet rather than letting editors paste classed markup:

```yaml
_inputs:
  title:
    type: html
    options:
      styles: .cloudcannon/styles/editor.css
      bold: true
      italic: true
      link: true
```

**Decompose a multi-semantic value** when the pieces have distinct meaning — separate fields, and the component owns the HTML structure:

```json
{ "text": "Star us on", "link_text": "GitHub", "link_url": "https://github.com/..." }
```

not one field holding `"<span class='text-center'>Star us on <a class='underline' href='...'>GitHub</a></span>"`.

## Section titles and buttons in child components

When a component renders a section title or button text from props, register the component and wrap it with `<editable-component>` so `data-prop` paths inside resolve relative to the component's data scope. Use `data-editable="text"` on the heading and `<editable-text>` on the button label.

**Buttons.** Render a button only when its label has text, because an empty one still shows its shape ([Empty and missing fields](#empty-and-missing-fields)). Test the trimmed label alone, not the label and URL together, and fall the URL back to a safe default, so a missing URL never hides the button:

```html
<!-- render only when the trimmed label is non-empty; href falls back to "/" -->
<a href="/" class="button" data-editable="text" data-prop="cta.label">Contact us</a>
```

In template terms: test `cta.label?.trim()`, not `cta.label && cta.url`, and pass `cta.url || "/"` as the href. A plain text link has no shape of its own, so it renders empty like other text.

## Third-party component fields

When a third-party component renders props internally and doesn't pass through HTML attributes, editable text and image regions can't be placed on its rendered output. Create a thin wrapper component, register it, and put `data-component` on the array item. On a data change the item re-renders and the wrapper passes the new props through.

For sections built around third-party components that don't expose attributes, extract the whole section into its own registered component so it re-renders on any data change. That covers title, content and order updates together.

## Component editables backed by data files

Use `data-prop="@data[key]"` on `<editable-component>` for a component backed by a data file. See [Shared-data / computed-content handling](#shared-data--computed-content-handling) for the full pattern table.

**Component prop names must match the data file's key names exactly, case-sensitively** — the re-renderer passes data file values straight through as props.

## Layout parts a switch shows or hides

For a layout part that a field shows or hides, such as an announcement bar or a page's "hide banner" switch:

- Always render the part's `<editable-component>` wrapper.
- Put the show/hide condition inside the component, so a hidden part leaves only the empty wrapper.
- When the switch lives in a different file from the part's data, such as a page field over a data file, bind it on the same wrapper with `data-prop-<name>`. Add the binding only on pages that have the field.

```astro
---
const { hideAnnouncement } = Astro.props;
const hiddenProp = hideAnnouncement === undefined ? {} : { "data-prop-hidden": "hideAnnouncement" };
---

<editable-component data-component="announcement" data-prop="@data[navigation].announcement" {...hiddenProp}>
  <Announcement {...navigation.announcement} hidden={hideAnnouncement} />
</editable-component>
```

`Announcement` renders nothing when `hidden` is true.

**Why:** the editor re-renders a component into its wrapper. A wrapper left out when the part is hidden can't bring it back when the switch flips. The wrapper is in the template, so every build of the site has it: outside the editor it is an unstyled, empty inline element with no box. Inside a flex or grid container it is still an item, and can take a gap.

## Cross-collection select inputs

Many sites use a `select` input to reference another data file — `author: <slug>` on a post pointing into an authors data file, `category: <slug>` into categories. The frontmatter stores the slug; the rendered card shows fields from the referenced file.

The select is editable in the sidebar by default, but **the rendered card won't update on change** unless the wiring is right. What works:

1. **A data file holding a top-level array**, each item with a `slug`.
2. **`data_config`** exposing that file, so the select's option source resolves, plus a `select` input with `value_key: slug` so the frontmatter stores the bare slug rather than an object.
3. **A dedicated registered component** that takes the slug as a prop and does the lookup **internally**. The lookup must live inside the registered component — not in the page template — because that is the code that re-runs when CloudCannon re-renders.
4. **An editable wrapper at the call site** with `data-prop` pointing at the slug field. A React, Vue or Svelte component needs the slug under a named prop → [§ Registered component values are objects](#registered-component-values-are-objects).

When the editor changes the select, CloudCannon re-renders the component with the new slug, its lookup re-runs, and the displayed fields update live.

**Anti-pattern — silent breakage.** Doing the lookup in the page template and passing the resolved object to a static child: the frontmatter still updates when the editor changes the select, but the displayed object was computed at build time from the _previous_ slug, and nothing re-renders. The sidebar feels broken — the change happens but the page doesn't reflect it. Move the lookup into the registered component.

## Content from an external system

Read when a commerce platform, CMS or API owns some records (products, events, listings) and editors pick them or add content around them.

**MUST:** commit a snapshot of the external records as data files, refreshed by a sync script that runs before the build, and render picked records from that snapshot.
**Why:** registered components re-render in the browser without the build's API access, and pickers read their options from a file. A fetch at render time has nothing to call in the editor.

- Run the sync from the `prebuild` script, and keep the committed snapshot when the sync fails, so the build still passes.
- Expose the snapshot through `data_config` and pick from it with `value_key` set to the record's stable key (a handle or ID). Then follow [§ Cross-collection select inputs](#cross-collection-select-inputs): the lookup lives inside the registered component.
- Values that change between builds (price, stock) show their snapshot value in the editor. Say so in the [editor README](../cloudcannon-configuration/configuration.md#editor-readme).
- Mark what the snapshot renders as `external` in the census, with an [editor note](#mark-parts-editors-cant-change).

**Editorial content around each record.** Give each record a companion file named by its key (`product-pages/<handle>.md`), in a collection whose route builds one page per record.

- Create missing companion files from the sync script. Never edit or delete existing ones, since they hold editors' content; list orphans for the user to remove.
- Run the sync locally and commit the new files. CloudCannon lists the repository's files, so a file the build creates never appears in the editor.
- Turn off adding, renaming and deleting on that collection — see [cloudcannon-configuration/configuration.md § Limit what editors can do to a collection's files](../cloudcannon-configuration/configuration.md#limit-what-editors-can-do-to-a-collections-files).

## Conditional editable-image on shared components

When a shared component is used across collections, not all contexts have the same fields. One collection may store an `image` field while another computes its featured image from an array, so there is no `image` field to bind. Wrapping unconditionally in an image region errors on the pages where the field doesn't exist in the data scope.

Add an optional prop naming the image path, and only render the image region when it is provided. Pages whose data includes the field pass the prop; pages without it omit it.

## Component re-rendering

For full live preview — not just text and image updates — components must be resolvable by the integration so the component region can re-render them in the browser when data changes. Each stack does this through its own `@cloudcannon/editable-regions` integration — explicit registration in Astro and Next.js, partial lookup in Hugo, include lookup in Eleventy's Liquid; the resolved key is what `data-component` refers to.

**What re-runs and what doesn't.** Registered components re-render in the browser with the props CloudCannon passes. Parent page-level logic does **not** re-run — top-level data loading in a page template, layout-level fetches, and anything else outside the component. If the component needs data its parent normally loads, pass it via props or load it inside the component.

Text and image regions provide the most value with the least complexity. Component registration is the next step for templates where full live preview is a priority.

### Detecting the editor and skipping build-only logic

`ENV_CLIENT` is a global the integration defines in the editable-regions client bundle, where it is `true`; in a normal production build it is absent or `false`. Branch on it to skip build-only work — server-only APIs, image processing, external fetches at render time — while still rendering the same markup.

**`ENV_CLIENT` does not affect the production HTML.** It only tree-shakes the editable-regions client bundle, so it cannot fix anything about the _initial_ render inside the editor. For that, use the `.cms-editor-active` CSS hook instead.

The access syntax differs per integration — a build-time environment value in some stacks, a template global in others. See your SSG's reference, and [editable-regions-internals.md § Detecting the Visual Editor](editable-regions-internals.md#detecting-the-visual-editor) for all three detection mechanisms and when each applies.

**Components whose JS fights the editor** — carousels and animation libraries that manage their own DOM, components with shadow DOM that doesn't serialize cleanly, or anything too complex for the editor to re-render — need an editing fallback: a display-only component that resembles the real one and carries the editable attributes. The live site keeps the real component; only the editor's renderer is swapped. A fallback duplicates markup, so keep the two side by side and mirror structural changes.

### React, Vue and Svelte components

Keep these in their framework. Register each top-level one with its framework's function, importing only the frameworks the site uses. The calls go in the file the SSG's setup loads in editor mode — see that SSG's `visual-editing.md`. Each framework's function and import path:

- React → [react/visual-editing-reference.md](react/visual-editing-reference.md), which also holds React's rules for JSX markup, rich text hosts and `<template>` blueprints
- Vue → [vue/visual-editing-reference.md](vue/visual-editing-reference.md), which also holds Vue's rules for template markup and rich text hosts
- Svelte → [svelte/visual-editing-reference.md](svelte/visual-editing-reference.md), which also holds Svelte's rules for template markup, rich text hosts, `<template>` blueprints and context in registered components

Each function mounts the component into a detached `<div>` and diffs that `<div>`'s children into the region host, so the host is always outside the component → [§ Where does the registration go](#where-does-the-registration-go--component-root-or-call-site).

#### Registered component values are objects

**MUST:** bind a registered React, Vue or Svelte component's region to an object.
**Why:** the value becomes the component's props, so a string or an array leaves every declared prop `undefined`.

First reshape the data so the region binds to an object: nest the fields the component needs under one key. When the data can't be reshaped, bind a string or array field with `data-prop-<name>="<field>"` in place of `data-prop`; it arrives as `{ <name>: value }`:

```html
<editable-component data-component="author-card" data-prop-author="author">
  <!-- the component, rendered with `author` as a prop -->
</editable-component>
```

The name is lowercased → [editable-regions.md § Quick Attribute Reference](editable-regions.md#quick-attribute-reference). React adds a rule for TSX → [react/visual-editing-reference.md § Registered component values in TSX](react/visual-editing-reference.md#registered-component-values-in-tsx).

#### Images in registered components

**MUST:** in a registered component that renders an image from a path content stores, wrap the image in an image region bound to that path:

```html
<editable-image data-prop-src="image" data-prop-alt="image_alt">
  <img src="/images/hero.jpg" alt="Hero" width="480" height="320" />
</editable-image>
```

The same applies when the component's code maps the stored path to an import — an Astro component that looks the path up in an `import.meta.glob` of images and renders the optimised import, say. Wrap the rendered `<img>` in the image region and bind it to the stored path.

**Why:** the component renders the stored path as-is. An image uploaded or picked since the last build isn't in the build output, or in an import map, so it shows broken until the next build. The image region swaps in CloudCannon's preview URL, which shows it straight away.

**State resets on every re-render.** Each re-render mounts a new app, so `useState`, `ref()` and `$state` values return to their initial values after every edit — an open tab or accordion closes. A plain script behaves differently → [§ Other scripts](#other-scripts).

To make nested content editable within a framework component you may need to refactor it slightly so there are suitable elements to attach editable attributes or web components to. The component handles overall re-rendering; inner text and images should still be individually editable where possible.

**Hydration gotcha.** A region inside a hydrated component needs an `EditableRegions` root inside that component — see [§ Whole-page framework sites](#whole-page-framework-sites--the-editableregions-root). Without one, the region writes into the server-rendered HTML before the framework hydrates and replaces it, so edits appear to do nothing. Content controlled by component state may not be a good candidate for inline editable regions.

**Gate side effects with `window.inEditorMode`.** A component that fetches, submits forms, or loads third-party scripts renders the same markup in the editor but skips the API calls and script loads. Editable regions do not block runtime `fetch()`, but the preview iframe often differs from production (CORS, auth cookies, relative URLs); test in the Visual Editor if the UI depends on it.

### Whole-page framework sites — the `EditableRegions` root

Applies when React, Vue or Svelte renders and hydrates the whole page, from the root layout down, and to each hydrated island that holds regions. An island gets its own root, inside the island's component around its template; regions in the static HTML around it need none.

**MUST:** wrap every editable region the framework renders in an `EditableRegions` root: one in the root layout on a whole-page site, one inside each island on an islands site.
**Why:** the runtime connects regions as soon as it loads. A region with no editable ancestor connects as an orphan and writes its value into the DOM straight away, which can be before the framework hydrates that markup. Regions inside the root don't mount until the root connects, and the root connects only once its component has mounted, after hydration.

When the layout already has a single element around the whole page, turn that element into the root, with the same `tag` and classes, rather than adding another.

**Portaled UI** — dialogs, menus and command palettes — renders into `<body>`, outside the root. Leave regions out of it, and edit the same data where it renders in place.

Each framework entry point exports the root; each framework's file names its import path and mount hook — [React](react/visual-editing-reference.md#the-react-editableregions-root), [Vue](vue/visual-editing-reference.md#the-vue-editableregions-root), [Svelte](svelte/visual-editing-reference.md#the-svelte-editableregions-root).

How it behaves:

- It renders one element, set by the `tag` prop (default `div`), with `data-editable="_dynamic" data-prop=""`. Other props and attributes are forwarded, except `data-prop*` and `data-literal*`, which it drops.
- The runtime's page scan skips `_dynamic` elements, so nothing connects the root except the component itself. If the runtime hasn't loaded when the component mounts, the root waits for the `editable-regions:load` event.
- A region inside the root that connects first queues on the root element and stays unmounted. The root replays the queue when it connects.
- `data-prop=""` binds the root to the current file, so `data-prop` paths inside it resolve exactly as they would at the top of the page.
- The root disconnects when its component unmounts.

Layout elements that render no regions, such as a component that only triggers the editor-only registration import, can sit outside the root.

## SSGs without component support

Applies only when the SSG's `overview.md` says its integration can't render the site's templates. Currently that means Eleventy sites on Nunjucks. Everywhere else, a section that needs re-rendering becomes a component, and this section doesn't apply.

A template language without component support can still be visually editable, as long as no section needs live re-rendering. Nunjucks usually qualifies, and its sites keep their includes. Its includes read the caller's context rather than taking props, so each region's `data-prop` is the real front-matter path. Props only pass through macros, which few sites use.

On Nunjucks:

- **Primitive regions work** (`text`, `image`, `array`, `source`, `@content`, `@data`), and need no integration installed, because the editor loads the runtime itself.
- **Page builders use template arrays**: one `<template>` blueprint per block type instead of per-item `data-component` — see [§ When HTML `<template>` blueprints are needed](#when-html-template-blueprints-are-needed).
- **Computed output updates only after a rebuild** — filtered values, conditionals, class and style bindings. Record those sections in the census with a rebuild note rather than a `component` treatment.

**MUST NOT:** port templates to another template language to get component regions without asking the user.

The full rules are in [eleventy/visual-editing-reference.md § Nunjucks sites](eleventy/visual-editing-reference.md#nunjucks-sites).

## Schema file gates prop forwarding on re-render

When a registered component is re-rendered inside the visual editor, the **CloudCannon schema file** for that collection determines which fields are forwarded as props. A field that exists in the entry's frontmatter and parses cleanly through the SSG's own content schema is still **stripped from props on re-render** if it is not declared in the CloudCannon schema's shape. This applies to nested fields too — declaring a key at the top level is not enough if the section reads it from a nested object.

**A hidden `_input` in `cloudcannon.config.yml` does not fix this.** `_inputs` control how fields render in the sidebar; they have no effect on which fields are forwarded to a re-rendered component. The schema file is the gate.

### Symptom → diagnosis

The component renders correctly in the production build but is missing data inside the visual editor:

1. Log the keys of the props the component received and view it in the editor preview — console logs aren't reachable from inside the iframe.
2. Compare the surviving keys against the entry's frontmatter on disk. The stripped keys are the diagnostic.
3. Open the relevant schema file under `.cloudcannon/schemas/`. The stripped keys will be absent from its shape, or absent from the relevant nested object.
4. Add the missing keys with sensible default values. Reload the editor — they appear in props immediately, with no save or rebuild required.

## Load-time behaviour in the editor

**MUST:** in editor mode, keep every element in its final, static, interactive state, changing only when the editor changes it.
**Why:** the editor shows elements before any script touches them, and every edit re-renders markup and resets what scripts applied. A reveal never runs, a counter overwrites the field's value, and an autoplaying component fights the editor's DOM updates.

View each section without its scripts, and again after an edit re-renders it. Then:

- **Override** anything hidden, faded, offset, unclickable or mid-animation with editor-mode CSS under `.cms-editor-active`. Undo every property the hidden state sets, not a fixed list.
- **Stop** anything that changes on its own — timers, autoplay, observers, rotators — under `window.inEditorMode`.

Common cases:

| Pattern                                                                                                   | In the editor                                                                                                               | Fix                                                                                                                             |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Reveal and entrance animations (`reveal`, `aos-*`, `fade-in`, `animate-on-scroll`, motion props)          | Re-rendered nodes get the hidden state but not the class a script adds; the hidden state can set `pointer-events: none` too | CSS override, and mark the elements active under `window.inEditorMode`                                                          |
| Layers with `pointer-events: none` over text, such as a decorative overlay or a copy layer above a banner | The regions under them can't be clicked                                                                                     | Restore `pointer-events: auto` on the regions under `.cms-editor-active`                                                        |
| Count-ups, typewriters, text rotators                                                                     | They rewrite `textContent`, overwriting what the editor just wrote                                                          | Early-return under `window.inEditorMode`, leaving the field's value                                                             |
| Carousels, sliders, autoplay                                                                              | They move their own DOM, so an edit lands on the wrong slide or throws `removeChild` errors                                 | Stop autoplay and show the slides statically, or use an [editing fallback](#detecting-the-editor-and-skipping-build-only-logic) |
| Click interceptors (lightboxes, video players)                                                            | They take the click the editor needs to open the region                                                                     | Early-return under `window.inEditorMode`                                                                                        |

CloudCannon adds `.cms-editor-active` to `<body>` when a page loads inside the Visual Editor ([docs](https://cloudcannon.com/documentation/developer-articles/detecting-your-site-is-loaded-in-the-visual-editor/)). An override in global CSS works on initial load and after re-renders. Adapt the selector and the properties to what the site's hidden state sets:

```css
.cms-editor-active .reveal {
  opacity: 1;
  transform: none;
  pointer-events: auto;
  transition: none;
  animation: none;
}
```

In a registered component, the editor check from [§ Detecting the editor](#detecting-the-editor-and-skipping-build-only-logic) can also skip the hidden state at render, so re-rendered output never carries it. The CSS override still covers the initial HTML.

`window.inEditorMode` is already `true` when the page's first inline `<head>` script runs, so it is set before deferred scripts, `DOMContentLoaded` and `load`. An early return under it works for any load-time script. For reveal JS, mark the elements active first:

```javascript
if (window.inEditorMode) {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("active"));
  return;
}
```

### Other scripts

Scripts don't re-run on markup the editor re-renders:

- **Inline scripts** inside a re-rendered component are inert — the diffed-in `<script>` never executes.
- **Global bindings** (`DOMContentLoaded` handlers, `querySelectorAll` over component classes, jQuery `ready`) bind once at load and miss the fresh DOM.
- **Prefer** CSS state selectors (`:checked`, `:target`, `[open]`, `details`) over JS-toggled classes for anything an editor should see, so re-rendered markup behaves without a script.
- **Scope** per-instance `<style>` and scripts to the instance (an id or data attribute), so a component used twice doesn't collide.

**Audit flag:** flag any pattern from the table above early. Search CSS for `opacity: 0` and `pointer-events: none`, JS for `IntersectionObserver`, `textContent =`, `setInterval`, `autoplay` and click listeners, and markup for the class names above. Note the files responsible so they can be patched when regions are wired up.

## Troubleshooting

Symptom → cause → fix for regions that don't appear, don't update, or write to the wrong place is in [troubleshooting.md](troubleshooting.md).
