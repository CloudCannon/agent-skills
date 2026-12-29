# Content Translation Scripts

The mechanical half of [Part 2](../content-directories.md) — finding the files to translate, merging, validation — automated so the AI only does the translating. Part 1 uses the RCC's `prepare-translations` and `merge-translations` commands instead → [locale-files.md](../locale-files.md).

Run the scripts with `node` from the project root. In the paths below, `<skills-dir>` is wherever the skills are installed — `.agents/skills/`, `.cursor/skills/`, or a plugin directory. Both support `--help`.

## `prepare-content-translation.mjs`

Compares every file under a locale content directory (subfolders included) against the source file at the same relative path, and writes a task manifest of the files needing translation: translatable frontmatter by path (`content_blocks.0.title`), body content, and any frontmatter it can't read safely under `manual_frontmatter`. The manifest goes in the working directory as `.translation-task-<locale>-content-<locale-dir>.json`, so runs on different directories don't overwrite each other.

```bash
node <skills-dir>/translate-site/scripts/prepare-content-translation.mjs \
  --source-dir src/content/blog \
  --locale-dir src/content/blog_fr \
  --locale fr
```

| Flag                  | Meaning                                               |
| --------------------- | ----------------------------------------------------- |
| `--source-dir <dir>`  | Source content directory (e.g. `src/content/blog`)    |
| `--locale-dir <dir>`  | Locale content directory (e.g. `src/content/blog_fr`) |
| `-l, --locale <code>` | Locale code (required)                                |
| `-o, --output <path>` | Task manifest output path                             |

It skips fields that are structural on any site by name (`url`, `src`, `class`…), by suffix (`_url`, `_color`…) and by value (paths, dates, numbers). Fields structural on one site go in `translate-site-skip-fields.json` in the working directory, which the script reads automatically: a JSON array of field names (`tags`) and dotted paths with `*` for any one segment (`menu.*.parent`). See [content-directories.md § Review the fields before translating](../content-directories.md#review-the-fields-before-translating). Commit that file.

## `merge-content-translation.mjs`

Replaces each translated field's lines in the YAML and the body, then reads the frontmatter back. A file whose translated fields don't read back exactly, or whose other fields changed, is left unchanged with a warning, and the manifest is kept. A translated body whose code blocks, headings, link targets or MDX components differ from the source is written with a warning, and the manifest is kept. Otherwise the manifest is deleted. See [content-directories.md § Phase 2.3](../content-directories.md#phase-23-merge).

```bash
node <skills-dir>/translate-site/scripts/merge-content-translation.mjs \
  --input .translation-task-fr-content-src-content-blog_fr.json
```

| Flag                 | Meaning                       |
| -------------------- | ----------------------------- |
| `-i, --input <path>` | Task manifest path (required) |
| `--dry-run`          | Print changes without writing |

## `frontmatter.mjs`

The YAML frontmatter scanner both scripts use. It has no dependencies, so the scripts run from the skills directory with nothing installed. It reads block mappings and sequences, plain and quoted scalars (including quoted values over several lines) and `|` / `>` block scalars, and reports anything else (anchors, aliases, `|+`) as unsupported rather than guessing.

## `compare-bodies.mjs`

The merge script's body check.
