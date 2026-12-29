# Configuration

Read first when writing or customizing `cloudcannon.config.yml` and `.cloudcannon/initial-site-settings.json`. These are the steps for every SSG: generate a baseline, review it, customize it, then verify it. The SSG's own `configuration.md` adds what differs; its `overview.md` gives the reading order.

Read the [Verification checklist](#verification-checklist) before you start, so you know what to aim for. The phase isn't done until every item in it, and in the SSG's checklist, is checked.

**On a site already on CloudCannon that is only switching to editable regions,** the checklist items that switch touches are required: the blocking gates, the build command check, and the `_structures` and `_inputs` the new regions need. The rest — the editor README, collection groups, index-page schemas — is optional.

## Generate a baseline

```bash
npx @cloudcannon/cli configure generate --auto --initial-site-settings --ssg <ssg>
```

The individual `detect-*` subcommands, for cross-checking the audit, are in [cloudcannon-cli-guide.md](cloudcannon-cli-guide.md). A site that already has CloudCannon config keeps it — see [SKILL.md § Do this before writing any configuration](SKILL.md#do-this-before-writing-any-configuration).

When the CLI is unavailable (sandbox network limits, a version mismatch), or the content files don't exist yet because a later phase creates them, write the config by hand from the audit. The review and customization below still apply.

**When no content files exist yet** (content still lives in a headless CMS), write the planned front matter from the audit's field mapping with a throwaway script, and run the file-reading checks on it: field completeness, `_inputs`, schema files, URLs and the content schema. Phase 3 grows the same mapping into its converter ([migrate-to-cloudcannon/headless-cms.md](../migrate-to-cloudcannon/headless-cms.md#write-one-converter)).

## Review the generated config

| Key                  | Rule                                                                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`             | Remove it if the CLI wrote one — see [configuration-gotchas.md § `source`](configuration-gotchas.md#verify-the-cloudcannon-clis-source-path).                                                                           |
| `collections_config` | One entry per content collection from the audit, with no defunct keys (`output: true`, `singular_key`, `parser`, `collections_config_override`); a collection with a `url` outputs pages, `disable_url: true` stops it. |
| `paths`              | Asset directories only; a collection's path goes on its `collections_config` entry and a dataset's on its `data_config` entry.                                                                                          |
| `timezone`           | Replace the CLI's value (the machine it ran on) with the site's own timezone as an IANA name such as `Australia/Melbourne`, and ask when the site doesn't set one.                                                      |

**Why `timezone` matters:** CloudCannon reads and writes date fields in this zone.

The CLI's collections aren't always right. Change one that is obviously odd, such as a collection at the repository root, to what the audit says it should be.

### Build settings

Put `ssg` at the root of `.cloudcannon/initial-site-settings.json`, and nest every other build key (`install_command`, `build_command`, `output_path` and the runtime versions) under `build`. The flat format, with `build_command` at the root, is defunct. The values for each key are in the SSG's `configuration.md`.

- **Put** every pre- and post-build step in the build command — see [build-commands.md](build-commands.md).
- **Change** an existing CloudCannon site's build settings with `cloudcannon sites update-build-config` or in **Site Settings > Builds > Configuration** — see [`cloudcannon-cli` § Changing build configuration](../cloudcannon-cli/commands.md#changing-build-configuration). The file is read only when the site is first created.

## Customize the config

The baseline has collections and paths, but no input types, structures, select data or toolbars. Customize it from the audit.

### Fix content when the config needs it

Add or normalize a field in the content files when the config needs it to work: `_schema` on each file that doesn't use the `default` schema, one `date` format. Leave structural changes (moving files, new fields that change rendering, reorganizing collections) to the content phase.

**Why:** settling for config that works around inconsistent content leaves it wrong or fragile.

### Customization checklist

- **`_inputs`:** give every field editors see an explicit input — see [§ Configure every field explicitly](#configure-every-field-explicitly) and [inputs.md](inputs.md). Pick `text`, `textarea`, `markdown` or `html` from how the template renders the field — see [configuration-gotchas.md § Choose text, markdown or html inputs](configuration-gotchas.md#choose-text-markdown-or-html-inputs-from-how-the-template-renders-the-field). A field whose value comes from a fixed set (`variant`, `target`, `size`, `align`, `theme`, `columns`) is a `select` — see [configuration-gotchas.md § Configure variant / enum-like fields as select inputs](configuration-gotchas.md#configure-variant--enum-like-fields-as-select-inputs).
- **`_structures`:** every array and object input needs one, except an array of primitives, which takes a `<field>[*]` input — see [structures.md § The four rules](structures.md#the-four-rules-read-first).
- **`icon`:** give every collection one that reflects its purpose (`wysiwyg` for pages, `post_add` for posts, `settings` for data). Icons come from a fixed subset of Material Symbols, and an invalid name falls back to the default, so check the name in the JSON schema (`place` isn't in it; `location_on` is).
- **`collection_groups`:** group the collections in the sidebar. A group only shows collections that have a `collections_config` entry — see [configuration-gotchas.md § `collection_groups`](configuration-gotchas.md#collection_groups-requires-matching-collections_config-entries).
- **`_editables`:** set `_editables.content` for the Content Editor. Set a region's toolbar on its field's input `options` — see [configuration-gotchas.md § Set region toolbars on the input](configuration-gotchas.md#set-region-toolbars-on-the-input-not-in-_editablestext-or-block). Defining one toolbar key turns every omitted key off, in `_editables` and in input `options` alike — see [configuration-gotchas.md § Rich text input toolbar options](configuration-gotchas.md#rich-text-input-toolbar-options-follow-the-same-omitted--false-rule-as-_editables).
- **Editor styles:** when the audit found styled HTML in content fields (spans with classes for accent colours or emphasis), define semantic classes in `.cloudcannon/styles/editor.css` and reference it from `type: html` inputs with `options.styles`. Editors then apply the style from the toolbar. How to convert each kind of styled HTML is in [content.md § Styled HTML in front matter](../migrate-to-cloudcannon/content.md#styled-html-in-front-matter).
- **`markdown`:** turn on only the syntax the site's renderer reads, and turn off toolbar buttons that would save HTML the renderer drops — see [configuration-gotchas.md § Match `markdown.options`](configuration-gotchas.md#match-markdownoptions-to-the-sites-renderer-and-the-toolbar-to-markdownoptions).
- **`_snippets`:** configure snippets for non-standard syntax in markdown content — see the [`cloudcannon-snippets`](../cloudcannon-snippets/SKILL.md) skill.
- **Select options:** configure the options of every `select` and `multiselect`, in a dataset or `_select_data` — see [configuration-gotchas.md § Editor-owned option lists](configuration-gotchas.md#editor-owned-option-lists). For values with friendly display names, use objects with `value_key: id` — see [configuration-gotchas.md § Configure icon fields as select inputs](configuration-gotchas.md#configure-icon-fields-as-select-inputs). When the values are a collection's files, read [inputs.md § Select values from a collection](inputs.md#select-values-from-a-collection).
- **Schemas:** define each collection's schemas per [schemas.md](schemas.md), and what editors can create per [§ New files and the Add button](#new-files-and-the-add-button).
- **Data files:** register datasets in `data_config` and put editable data files in a collection — see [configuration-gotchas.md § Data files: editing and datasets are separate](configuration-gotchas.md#data-files-editing-and-datasets-are-separate).
- **`file_config`:** write it as an array of entries, each with a `glob` (`- glob: src/data/theme.json`). The map keyed by file path is invalid. Use it for inputs on data and config files, and where key names would collide at a broader level; `$` is the file root — see [inputs.md § The file root](inputs.md#the-file-root).

### Configure every field explicitly

Give every field editors see an `_inputs` entry with the right type: `textarea` for multi-line text, `datetime` for dates, `image` for image paths, and so on.

**Why:** a field with no entry falls back to CloudCannon's inference from its name and value, which is often wrong. Inference is a fallback, not configuration.

When unsure whether a field is for editors, check whether its value shows as visible text on the built page. If it does, give it an input. Hide only fields the build uses internally, such as a lookup key — see [§ Hide developer-only fields](#hide-developer-only-fields). Where the full field list comes from is in the SSG's `configuration.md`.

### Hide developer-only fields

Hide `layout`, `_schema` and other routing or rendering keys:

```yaml
_inputs:
  layout:
    hidden: true
  _schema:
    hidden: true
```

CloudCannon hides any key that starts with `_`, such as `_schema`, without an `_inputs` entry. Give it `hidden: true` anyway, so the config states what editors see instead of relying on the default.

Scope `hidden` as narrowly as the fields need: a global `hidden` on a common key such as `url` also hides fields that editors need elsewhere — see [inputs.md § Where `_inputs` live](inputs.md#where-_inputs-live).

### Upload name clashes

A name clash needs no config. When an upload's name already exists, CloudCannon asks whether to use the existing file or upload it again. Uploading again saves a numbered copy (`photo-1.jpg`) and leaves the existing file alone.

### Consolidate single-file collections

Remove each collection that holds only one file. Move a lone page into the `pages` collection, with its own schema when its fields differ (see [schemas.md](schemas.md)), and move section data shared across pages (a CTA, testimonials) into a data file. The SSG's `configuration.md` has the steps.

**Why:** a collection of one adds a sidebar entry with nothing to browse.

Two collections stay with one file: the `data` collection for site settings, and one collection per locale when locales need URL prefixes one `url` can't give (`en/` at `/`, `de/` at `/de/`).

When the files for one collection live in different folders, ask the user. Suggest moving them into one folder when the built site stays the same, and update the routes that read them. Don't point one collection at a shared parent folder instead: editors then browse that folder's subfolders, not a list of pages.

### Split nested subdirectories into their own collections

When `pages` holds subdirectories that are distinct groups with their own URL prefix (`pages/services/`, `pages/landing/`), give each its own collection. Each gets a sidebar entry and its own URL pattern.

1. **Add** a collection for each subdirectory, with its own `path` and `url`:

   ```yaml
   services:
     path: src/content/pages/services
     url: "/services/[slug]/"
   landing:
     path: src/content/pages/landing
     url: "/landing/[slug]/"
   ```

   Their files leave `pages` with no glob change, because the collection with the most specific `path` wins — see [configuration-gotchas.md § Overlapping collections](configuration-gotchas.md#overlapping-collections-each-file-lands-in-one).

2. **Add** the new collections to `collection_groups`, under the same heading as `pages`.

## New files and the Add button

Without `add_options`, a collection's **+ Add** menu lists its schemas. Defining `add_options` replaces the menu with the options you list. A schema left out still applies to the existing files that use it.

Use `add_options` when:

- **A schema is for existing files only:** an index page, or a one-off page whose route is hard-coded. Leave it out of the menu.
- **The collection offers several page types:** name, order and give an icon to each.
- **New files go somewhere else:** a subfolder (`base_path`) or another collection (`collection`, such as drafts).

```yaml
collections_config:
  people:
    path: src/data/people
    add_options:
      - name: Staff Member
        schema: staff
        icon: badge
      - name: Author
        schema: author
        icon: edit
        base_path: authors
```

Each option takes `name` and `icon` (both default to the schema's), `schema`, `editor` (`visual`, `content` or `data`), `base_path`, `collection` and `default_content_file`. `schema` wins over `default_content_file` when both are set. An option with `href` and no `schema` is a link.

### Limit what editors can do to a collection's files

Three keys on the collection, each `false` by default:

| Key                    | `true` stops editors                         | Set it on                                                                                                                                                                                       |
| ---------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `disable_add`          | Adding files from the **+ Add** button       | Collections editors shouldn't add to, such as a fixed set of data or settings files                                                                                                             |
| `disable_add_folder`   | Adding subfolders from the **+ Add** button  | Collections whose glob or URLs don't expect subfolders — see [configuration-gotchas.md § A flat glob needs `disable_add_folder`](configuration-gotchas.md#a-flat-glob-needs-disable_add_folder) |
| `disable_file_actions` | Moving, cloning, renaming and deleting files | Collections whose files the build or config reads by path, such as data files                                                                                                                   |

```yaml
collections_config:
  data:
    path: src/data
    disable_add: true
    disable_add_folder: true
    disable_file_actions: true
```

- **The + Add button** disappears only when `disable_add` and `disable_add_folder` are both `true`. `add_options: []` has no effect.
- **The File browser** ignores all three, so anyone with access to it can still add, move and delete files there.

### Give every creatable option somewhere to open

Each option editors can create from needs an editor that works on a file that hasn't been built yet:

| Collection                                         | Set                                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Collections with a `draft` field                   | `editor: content` on the add option                                                                          |
| Every other collection edited in the Visual Editor | `new_preview_url`, chosen by [§ Choose where `new_preview_url` points](#choose-where-new_preview_url-points) |

**Why:** a new file has no output URL until it's built, so the Visual Editor shows the home page instead. A draft is never built, so it has no page to preview at all; the Content Editor doesn't need one. `new_preview_url` applies only to new files, not to drafts or other files the build leaves out.

Set `new_preview_url` on the collection as the default, and on a schema whose layout differs. A schema's value wins over its collection's.

```yaml
collections_config:
  pages:
    new_preview_url: /
    schemas:
      page_builder:
        path: .cloudcannon/schemas/page-builder.md
        name: Page Builder
        new_preview_url: /services/
```

The Visual Editor loads the preview page and renders the new file's front matter and body into its editable regions. A new file starts with its schema's values, so the regions show those until an editor changes them. Everything outside a region, the `<head>` included, shows the preview page's own content.

#### Choose where `new_preview_url` points

**MUST:** point `new_preview_url` at a page built through the same layout as the collection's files.
**Why:** the Visual Editor renders the new file into the target's layout. A different layout shows something other than the page the file builds, and its regions may not match the file's front matter.

The target can be in any collection. Use the first option the site allows:

| Option                                                        | When                                                                                                           |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `/`                                                           | A pages collection whose home page uses the same layout; other collections rarely share the home page's layout |
| The existing page with that layout least likely to be removed | Otherwise                                                                                                      |
| No `new_preview_url`, and `editor: content` on the add option | No built page uses that layout                                                                                 |

When the target is any page other than `/`, name it in the [Editor README](#editor-readme) and tell the user that deleting or renaming it leaves every new file in the collection without a preview. On a blog that is usually one of its posts. On a template, every post is placeholder content the site owner may delete, so say which post the preview depends on.

**MUST NOT:** add a page to the site only to serve as a preview target.
**Why:** the Visual Editor loads pages from the same build CloudCannon hosts, so the page is public on the live site.

**Common miss:** pointing at a page that has no content file, such as a hand-built contact page. It usually has a layout of its own.

`editor` on an add option sets the editor for new files only. Existing files open in the first `_enabled_editors` entry, so keep `visual` first in most collections — see [configuration-gotchas.md § `_enabled_editors` order](configuration-gotchas.md#_enabled_editors-order-is-the-default-editor).

## Editor README

Write `.cloudcannon/README.md` for editors. It shows on the Site Dashboard, so it's the first thing they see. Cover:

- **The site:** what it is and what content it manages
- **Quick links:** a `cloudcannon:collections/<name>` link to each collection
- **Collections:** what each holds, how to create, edit and delete items, and which editors it offers
- **Data files:** what each `data_config` file controls
- **Site settings:** where site-wide settings live (theme, navigation, social links)
- **New pages:** if a collection or schema sets `new_preview_url`, that a new page previews an existing page until it's built, and which page that is when it isn't the home page
- **Rich text components:** if the site has `_snippets`, the components editors can insert
- **Writing limits:** characters the site can't take in body text, when its SSG file names any

Write in plain language. Leave out technical terms such as YAML, front matter, schema and SSG, and the SSG's name and tools.

## Common mistakes

| Excuse                                                  | Reality                                                                                                                                                                                                                 |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "The CLI output is good enough"                         | It's a baseline with no input types, structures, select data or toolbars — see [§ Customize the config](#customize-the-config).                                                                                         |
| "I'll add `_inputs` later"                              | Configure inputs as you go, because missing inputs now mean broken editing later.                                                                                                                                       |
| "CloudCannon will infer the right input type"           | Inference is a fallback; give every field an explicit input — see [§ Configure every field explicitly](#configure-every-field-explicitly).                                                                              |
| "This array doesn't need a structure"                   | Every array of objects needs one or editors can't add items — see [structures.md § The four rules](structures.md#the-four-rules-read-first).                                                                            |
| "The optional field can stay out of the structure"      | Every field on any item goes in the structure's `value` with a default — see [structures.md § Optional fields](structures.md#optional-fields--common-mistake).                                                          |
| "It's just a string, `type: text` is fine"              | A field the component branches on is an enum and takes a `select` — see [configuration-gotchas.md § Variant fields](configuration-gotchas.md#configure-variant--enum-like-fields-as-select-inputs).                     |
| "Editors can type the values, so no options are needed" | Every select needs its options configured — see [configuration-gotchas.md § Editor-owned option lists](configuration-gotchas.md#editor-owned-option-lists).                                                             |
| "Data files don't need configuration"                   | They need inputs and structures like any content, and `data_config` only exposes them as datasets — see [configuration-gotchas.md § Data files](configuration-gotchas.md#data-files-editing-and-datasets-are-separate). |
| "These inputs worked on another site's data file"       | List this file's actual keys first, since mismatched inputs fail silently — see [configuration-gotchas.md § Data inputs](configuration-gotchas.md#data-inputs-must-follow-the-data-file-not-a-template).                |
| "The URL pattern looks right"                           | Test it against the build output, trailing slash included — see [collection-urls.md § Troubleshooting](collection-urls.md#troubleshooting).                                                                             |

## Verification checklist

Work through these, then the SSG's checklist, before moving to the next phase. One check per line.

### Blocking gates

- [ ] [Structures — mandatory rules](structures.md#the-four-rules-read-first) all pass: field completeness, array and object structure linkage, preview blocks, nested object preview icons
- [ ] `npx @cloudcannon/cli validate` passes

### Files

- [ ] The CloudCannon config file exists and is valid
- [ ] Build settings are nested under `"build"` in `.cloudcannon/initial-site-settings.json`
- [ ] The build command alone produces the complete output — see [build-commands.md § Checks](build-commands.md#checks). When the build still depends on a fetch that Phase 3 removes, check the `build` script's steps now and run the build at the end of Phase 3
- [ ] `.cloudcannon/README.md` exists with editor-facing documentation

### Collections

- [ ] `collections_config` has an entry for every collection from the audit
- [ ] No defunct keys: `output: true`, `singular_key`, `parser`, `collections_config_override`
- [ ] No non-content directories in `collections_config` (`lib`, `source`)
- [ ] No collection contains only a single file — see [§ Consolidate single-file collections](#consolidate-single-file-collections)
- [ ] `collection_groups` organize collections into logical sidebar groups
- [ ] Every collection has a `url` pattern with the correct trailing slash, or `disable_url: true` — see [collection-urls.md](collection-urls.md)
- [ ] For every file in every collection with a `url`, the computed URL equals the built path. Check every file, not a sample — see [collection-urls.md § Check every file against the build](collection-urls.md#check-every-file-against-the-build)
- [ ] Index pages whose fields differ from the items have their own schema — see [schemas.md § Index pages](schemas.md#index-pages)

### Inputs

- [ ] `_inputs` configured for common field types (images, dates, dropdowns, hidden fields)
- [ ] Every input has explicit config, with no reliance on type inference from the field name
- [ ] A collection or global input for a key that nested fields also use (`title`, `description`, `image`) sets `required`, a `label` or a `comment` only as `$.key`, unless every nested field with that name should get them. Structure values with the key define their own input for it — see [inputs.md § The file root](inputs.md#the-file-root)
- [ ] Every `select` and `multiselect` has its options configured — see [configuration-gotchas.md § Editor-owned option lists](configuration-gotchas.md#editor-owned-option-lists)
- [ ] Icon fields are `type: select` with `value_key: id` and named values, and `allow_create: true` only when the icon library resolves any name — see [configuration-gotchas.md § Configure icon fields as select inputs](configuration-gotchas.md#configure-icon-fields-as-select-inputs)
- [ ] Enum-like keys inside structure `value:` blocks — `icon`, `variant`, `target`, `size`, `align`, `theme`, `columns` — each have an `_inputs` entry on the structure value itself. Sweep `cloudcannon.config.yml` and every `*.cloudcannon.structure-value.yml` for those keys — see [configuration-gotchas.md § Where the input definition goes](configuration-gotchas.md#where-the-input-definition-goes)
- [ ] Numeric front matter values mapped to `text` inputs are quoted as strings
- [ ] Developer-only fields (`layout`, `_schema`, routing and rendering keys) have `hidden: true`
- [ ] `file_config` entries use the array format (`- glob: ...`)

### Images

- [ ] `paths.uploads` matches where the site stores images

### Editors

- [ ] Each collection's `_enabled_editors` has the preferred default editor first — see [configuration-gotchas.md § `_enabled_editors` order](configuration-gotchas.md#_enabled_editors-order-is-the-default-editor)
- [ ] Collections of `.md` files that don't build to a page have `_enabled_editors: [data]`

### Content specifics

- [ ] Styled HTML in front matter is handled per [content.md § Styled HTML in front matter](../migrate-to-cloudcannon/content.md#styled-html-in-front-matter)
- [ ] `<br />` tags in plain-text front matter that simulate lists are converted to HTML lists in `type: html` fields, or split into arrays. `<br />` in rich text fields is fine
- [ ] `markdown.options.table` is `true` if any content file has Markdown-syntax tables
- [ ] Every toolbar button whose `markdown.options` key is off saves HTML the site's renderer keeps
- [ ] Every boolean, switch or enum field in `_inputs` changes the render, or its `comment` says what it's for (metadata such as a structured-data type). A switch that toggles nothing on the page and says nothing is a broken field
- [ ] For every `data-editable="text"` region with a template fallback (`|| "default"`), the schema or structure-value default sets the same text as a real value, and existing content files are backfilled. Editors can't see a template fallback
- [ ] `grep -n "type: markdown" cloudcannon.config.yml`: every hit has its own `options:` block
- [ ] `grep -nE '(: |- )[&*][A-Za-z_]|<<:' cloudcannon.config.yml` finds no YAML anchors, aliases or merge keys — see [configuration-gotchas.md § No YAML anchors or aliases](configuration-gotchas.md#no-yaml-anchors-or-aliases)
- [ ] Every schema-default change is paired with a backfill across existing content files
- [ ] Every array or multiselect backed by a data file uses `values: data.<name>`, with no hard-coded copy of the values
- [ ] Every data file used as records or a select source is a top-level array, not an object keyed by slug. Items that are objects (authors, team) carry an explicit `slug` or `id` and are wired to a `_structures` entry; a list of strings (tags) stays strings, typed with `$[*]` — see [inputs.md § The file root](inputs.md#the-file-root). Nav and footer link lists in a settings file are exempt
- [ ] No template has a `length === 0 ? showAll : showSelected` toggle on a multiselect-driven field. Empty renders nothing, or the schema seeds defaults

### Schemas and the Add button

- [ ] `add_options` limits the Add button to schemas editors should create from
- [ ] Every front matter key used in a collection with schemas is in its schema file, or the schema sets `remove_extra_inputs: false`
- [ ] Every `_schema` value in a collection's files, and every `add_options[].schema`, is a key under that collection's `schemas` — see [schemas.md § `default` and `_schema`](schemas.md#default-and-_schema)
- [ ] Collections where editors shouldn't create files have `disable_add: true`
- [ ] Every creatable schema has `new_preview_url`, set on it or on its collection, or its add option has `editor: content`
- [ ] Every `new_preview_url` is the first option the site allows in [§ Choose where `new_preview_url` points](#choose-where-new_preview_url-points)
- [ ] Collections with a `draft` field use `editor: content` on their add options
- [ ] Sites with 3+ reusable block components have a page builder schema — see [migrate-to-cloudcannon/page-building.md § Array-based page builder](../migrate-to-cloudcannon/page-building.md#array-based-page-builder)

For pitfalls while configuring, see [configuration-gotchas.md](configuration-gotchas.md) and the SSG's `configuration-gotchas.md`.
