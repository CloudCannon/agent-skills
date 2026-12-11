# Snippet Gotchas

Common pitfalls when configuring CloudCannon snippets.

---

### Raw `key_values`: set `root_value_delimiter` and `string_boundary`

For typical `key="value"` attribute syntax, both belong in `format:`. The schema treats `format` and these fields as optional, but the parser’s defaults do not give you MDX/HTML-style parsing: without `root_value_delimiter` you get **Expected delimiter** (unless everything is implied via `allow_implied_values`). Without `string_boundary` including your quote character, quoted values are not parsed as strings. Template-based snippets set format internally; this applies to raw snippets.

```yaml
# Works
format:
  root_value_delimiter: '='
  string_boundary:
    - '"'

# Broken — missing root_value_delimiter
format:
  string_boundary:
    - '"'
```

---

### `key_values` models must be an array

Despite some CC docs examples showing `models` as an object (with source keys as map keys), the runtime validates `models` as an **array**. Use the same array format as template-based `named_args`:

```yaml
# Correct
models:
  - editor_key: id
    type: string

# Wrong — CloudCannon rejects this at runtime
models:
  id:
    editor_key: id
    type: string
```

---

### `_snippets_imports` can match unintended content

Don't use `_snippets_imports` during migrations — see [snippets.md § Configuration hierarchy](snippets.md#configuration-hierarchy) for the full rationale. The exception is a pre-built snippet that only an import provides — Hugo's built-in shortcodes, Eleventy's `{% raw %}` tag. Import those with an explicit `include` list naming only the entries content uses — see [hugo/overview.md § Built-in shortcodes](hugo/overview.md#built-in-shortcodes), [eleventy/overview.md § Raw tags in content](eleventy/overview.md#raw-tags-in-content).

---

### Snippets matching inside code blocks

Custom snippets can also match inside fenced code blocks. If content files contain code examples that use the same syntax as a snippet (e.g. a documentation post showing `:::note` admonition syntax in a ` ```md ` block), the snippet parser will treat those as real snippets.

Fix: set `escape_snippets_in_code_blocks: true` in the markdown options. This should be enabled whenever snippets are configured:

```yaml
markdown:
  options:
    escape_snippets_in_code_blocks: true
```

---

### Code blocks

A save rewrites every code block in the body, whether or not the editor touched it.

| Content has                                                               | A save                                                                                                                   | Fix                                                                                                                                               |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| A four-backtick fence around an example that holds a three-backtick fence | Writes the outer fence with three backticks, so the inner fence closes it and the example leaks into the page as content | Set `markdown.options.code_block_fences: "~~~"` and write the outer fences as `~~~`. Each save then rewrites that file's backtick fences to `~~~` |
| Options after the language (`title="app.js"`, `{1,4}`, `showLineNumbers`) | Keeps the language and drops the options                                                                                 | A raw snippet that matches the whole fence, options and code, with `strict_whitespace: true` on the snippet (example below)                       |
| Indented code blocks                                                      | Joins the lines into one paragraph                                                                                       | Set `markdown.options.treat_indentation_as_code: true`. A save then writes each block as a fenced block, which renders the same                   |

Set `code_block_fences` only on a site with nested fences: elsewhere it rewrites fences for nothing.

A snippet for fences with options. The space after `[[language]]` means a plain fence (` ```svelte `) doesn't match and stays an ordinary code block. The leading `\n` means it matches only fences at the start of a line:

````yaml
_snippets:
  code_block_with_options:
    snippet: "\n```[[language]] [[code_options]]\n[[code]]\n```"
    inline: false
    strict_whitespace: true
    params:
      language:
        parser: content
        options:
          editor_key: language
          raw: true
          forbidden_tokens: [" ", "\n"]
      code_options:
        parser: content
        options:
          editor_key: code_options
          raw: true
          forbidden_tokens: ["\n"]
      code:
        parser: content
        options:
          editor_key: code
          raw: true
````

The code is `raw`, so a snippet's syntax inside it stays text.

**MUST:** keep the leading `\n` in a fence snippet.
**Why:** without it, the snippet also matches a fence indented inside a list item, partway along the line, and a save pulls the content after it into the list. In MDX that can break the build.

Fences indented inside list items don't match, so a save drops their options. Tell the user which files have them, and point editors to the source view for those files.

---

### Import statements in content

Rich text editors show everything in the file, so editors see import statements (`import X from 'y'`) as text. Resolve components from one shared place instead — see [snippets.md § No imports in content](snippets.md#no-imports-in-content-one-shared-components-map). Each SSG's shared place is in its `<ssg>/overview.md`.

---

### Nested component children must use the `repeating` parser

For parent/child patterns like `<Tabs><Tab>...</Tab></Tabs>`, use the `repeating` parser with an **inline template** for the child — do NOT define the child as a separate `_snippets` entry. If you do, the content parser matches the child standalone before the parent's repeating parser runs, which empties the parent and breaks the match. See [raw.md](raw.md) for the `repeating` parser reference and a working example.

---

### Round-trip safety throws on unparseable stringify output

When CloudCannon serializes snippet data back to source text, it re-parses the output and compares the result. If re-parsing produces a different snippet sequence, it throws `"Stringified content would be unparseable"`. This usually means two snippets match overlapping syntax, or a format issue causes the re-parse to match differently. Fix the snippet config ambiguity rather than working around it.

---

### Don't use `argument` for HTML attribute values

The `argument` parser is designed for positional shortcode arguments (e.g. `{{<figure image.png>}}`). It does not work for values inside HTML `key="value"` attribute syntax — not even with `forbidden_tokens` or `string_boundary` in the format. The parser simply isn't built for that context.

**Always use `key_values`** for HTML attribute values. Pull the variable attributes into a single `[[placeholder]]` and leave fixed attributes in the literal text:

```yaml
# Correct — key_values for multiple variable attributes
snippet: |-
  <img [[img_attrs]] />
params:
  img_attrs:
    parser: key_values
    options:
      models:
        - editor_key: src
          type: string
        - editor_key: alt
          type: string
      format:
        root_value_delimiter: "="
        string_boundary:
          - '"'

# Correct — key_values even for a single variable attribute
# Fixed attributes (type) stay in the literal text after the placeholder
snippet: |-
  <source [[source_attrs]] type="video/mp4">
params:
  source_attrs:
    parser: key_values
    options:
      models:
        - editor_key: src
          type: string
      format:
        root_value_delimiter: "="
        string_boundary:
          - '"'

# Broken — argument parser cannot parse HTML attribute values
snippet: '<img src="[[src]]" alt="[[alt]]" />'
params:
  src:
    parser: argument
    options:
      model:
        editor_key: src
        type: string
```

---

### List a longer pattern before a shorter one it starts with

**MUST:** when one snippet's pattern starts with another's, list the longer snippet first in `_snippets`.
**Why:** matching follows the order of `_snippets`. A definition line `[^1]: The note.` listed after an inline `[^1]` snippet parses as the inline snippet followed by plain text, so editors get the wrong fields and the definition snippet never matches.

---

### `_cc_` snippets are deprioritized in matching

Snippet types starting with `_cc_` are sorted after all user-defined snippets in the matching loop. This means your custom `_snippets` entries always get first chance to match. You don't need to worry about hidden catchall patterns (`_cc_*_unknown`) stealing matches from your explicit snippet configs — whenever those `_cc_*` snippets exist in config, they still lose to your explicit entries first (migrations without `_snippets_imports` typically never load those catchalls).
