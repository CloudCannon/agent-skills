#!/usr/bin/env node
// Merges translations stored in content fields into a build-only copy of the
// locale files, then strips the attributes that carry them. Run it after the
// `mv`, before `rosey build`, and point `rosey build --locales` at <dest>.
//
// A component marks a keyed element with the field values:
//   data-rosey-value='{"<locale>":"…"}'                    its own data-rosey key
//   data-rosey-value-attrs='{"<attr>":{"<locale>":"…"}}'  its data-rosey-attrs-explicit keys
//
// The fields are the only source for a marked key: a locale with no value is
// deleted from that locale's copy, so `rosey build` keeps the original text.
// The locale files in the repo are never written.
//
// Usage:
//   node merge-field-translations.mjs --source _untranslated_site --locales rosey/locales --base rosey/base.json --dest .rosey-build-locales

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({
  options: {
    source: { type: "string" },
    locales: { type: "string" },
    base: { type: "string" },
    dest: { type: "string" },
  },
});
if (!args.source || !args.locales || !args.base || !args.dest) {
  console.error(
    "Usage: merge-field-translations.mjs --source <dir> --locales <dir> --base <base.json> --dest <dir>",
  );
  process.exit(1);
}

const SEPARATOR = ":";
const VOID = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);
const RAW = new Set(["script", "style"]);
const MARKER = /\sdata-rosey-value(?:-attrs)?=("[^"]*"|'[^']*')/g;

const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

function parseAttributes(text) {
  const attrs = {};

  for (const m of text.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    attrs[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return attrs;
}

// Resolves keys as Rosey's generator does: data-rosey-root replaces the root and
// clears namespaces, data-rosey-ns appends, and both apply to the element's own keys.
// Assumes well-formed SSG output; it is a tokenizer, not a full HTML parser.
function resolveValues(html, file, onValue) {
  const stack = [{ root: null, ns: null, keyed: false }];
  const tag =
    /<!--[\s\S]*?-->|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g;
  let m;

  while ((m = tag.exec(html))) {
    if (m[0].startsWith("<!--")) continue;
    if (m[1]) {
      const name = m[1].toLowerCase();
      const i = stack.findLastIndex((frame) => frame.name === name);

      if (i > 0) stack.length = i;
      continue;
    }
    const name = m[2].toLowerCase();
    const attrs = parseAttributes(m[3] ?? "");
    const parent = stack.at(-1);
    let { root, ns } = parent;

    if ("data-rosey-root" in attrs) {
      root = attrs["data-rosey-root"];
      ns = null;
    }
    if (attrs["data-rosey-ns"]) {
      ns = ns ? `${ns}${SEPARATOR}${attrs["data-rosey-ns"]}` : attrs["data-rosey-ns"];
    }

    const prefix = [root, ns]
      .filter(Boolean)
      .map((p) => p + SEPARATOR)
      .join("");

    // rosey generate has already captured an outer key's inner HTML, markers included.
    if (parent.keyed && (attrs["data-rosey-value"] || attrs["data-rosey-value-attrs"])) {
      throw new Error(`${file}: data-rosey-value on <${name}> inside an element with its own data-rosey`);
    }
    if (attrs["data-rosey-value"]) {
      if (!attrs["data-rosey"]) {
        throw new Error(`${file}: data-rosey-value on <${name}> without a named data-rosey key`);
      }
      onValue(prefix + attrs["data-rosey"], JSON.parse(attrs["data-rosey-value"]));
    }
    if (attrs["data-rosey-value-attrs"]) {
      const explicit = JSON.parse(attrs["data-rosey-attrs-explicit"] ?? "{}");

      for (const [attr, byLocale] of Object.entries(JSON.parse(attrs["data-rosey-value-attrs"]))) {
        if (!explicit[attr]) {
          throw new Error(`${file}: no data-rosey-attrs-explicit key for "${attr}" on <${name}>`);
        }
        onValue(prefix + explicit[attr], byLocale);
      }
    }

    if (m[4] || VOID.has(name)) continue;
    if (RAW.has(name)) {
      const close = html.indexOf(`</${name}`, tag.lastIndex);

      tag.lastIndex = close === -1 ? html.length : close;
      continue;
    }
    stack.push({ name, root, ns, keyed: parent.keyed || "data-rosey" in attrs });
  }
}

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) return htmlFiles(full);
    return /\.html?$/.test(entry.name) ? [full] : [];
  });
}

const baseKeys = JSON.parse(fs.readFileSync(args.base, "utf8")).keys;
const locales = Object.fromEntries(
  fs
    .readdirSync(args.locales)
    .filter((f) => f.endsWith(".json"))
    .map((f) => [
      path.basename(f, ".json"),
      JSON.parse(fs.readFileSync(path.join(args.locales, f), "utf8")),
    ]),
);

// Every marked key, with its non-empty value per locale.
const mapped = new Map();

for (const file of htmlFiles(args.source)) {
  const html = fs.readFileSync(file, "utf8");

  if (!html.includes("data-rosey-value")) continue;
  resolveValues(html, file, (key, byLocale) => {
    if (!baseKeys[key]) throw new Error(`${file}: resolved key "${key}" is not in ${args.base}`);
    const values = mapped.get(key) ?? {};

    for (const [code, value] of Object.entries(byLocale)) {
      if (typeof value !== "string" || !value.trim()) continue;
      // A key shared by several pages takes the last value; differing values are a content error.
      if (values[code] !== undefined && values[code] !== value) {
        console.warn(`merge-field-translations: conflicting values for ${code}:${key}`);
      }
      values[code] = value;
    }
    mapped.set(key, values);
  });
  fs.writeFileSync(file, html.replace(MARKER, ""));
}

// Rosey renders the page's own text for a key missing from the locale file.
let set = 0;
let original = 0;

for (const [key, values] of mapped) {
  for (const [code, locale] of Object.entries(locales)) {
    if (values[code] !== undefined) {
      locale[key] = {
        ...(locale[key] ?? { original: baseKeys[key].original }),
        value: values[code],
      };
      set += 1;
    } else {
      delete locale[key];
      original += 1;
    }
  }
}

fs.rmSync(args.dest, { recursive: true, force: true });
fs.mkdirSync(args.dest, { recursive: true });
for (const [code, data] of Object.entries(locales)) {
  fs.writeFileSync(path.join(args.dest, `${code}.json`), JSON.stringify(data, null, 2));
}
console.log(
  `merge-field-translations: ${mapped.size} mapped keys, ${set} translated, ${original} left to the original, in ${args.dest}`,
);
