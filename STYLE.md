# Skill authoring guide

Two kinds of rule live here. **Repo architecture** governs where a file goes; **writing style** governs what goes in it. Architecture comes first, because bad prose costs one file while a misplaced rule gets copied and then drifts.

Skills are consumed by AI agents with limited context windows. Prose is low signal per token — agents skim past paragraphs and miss rules buried inside them. Every addition to a skill should earn its tokens.

## Repo architecture

### A skill is a capability or a journey — never an SSG

**MUST NOT:** name a skill after an SSG (`migrate-hugo`, `troubleshoot-astro`). SSG-specific content lives in a `<ssg>/` directory inside the skill that already owns the concern.

**Why:** an SSG-named skill has to re-state every CloudCannon-side rule it touches, and the copies drift apart. One concern, one home, N thin SSG deltas.

There are two axes, plus one shared layer between SSGs, and each is expressed differently:

| Axis                                                           | Expressed as                                                                                                                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Concern — configuration, snippets, visual editing, translation | The skill                                                                                                                                                    |
| SSG — Astro, Hugo, Eleventy, Next.js, …                        | A `<ssg>/` directory inside that skill                                                                                                                       |
| Framework — React, Vue, Svelte                                 | A `<framework>/` directory beside the SSG directories, only where the skill needs one → [§ Framework directories](#framework-directories-are-a-shared-layer) |

**Common miss:** a rule that feels SSG-specific usually is not. "A collection that produces pages needs a `url` pattern" is a CloudCannon rule; "Astro's `build.format` decides whether that pattern needs a trailing slash" is the Astro delta. Split them and the base file stays reusable.

### The base file owns the rule; the SSG file owns the delta

**MUST:** state the generic rule in the skill-root file. `<ssg>/<same-name>.md` carries only what differs, and links back to the base in its opening line.

**MUST:** give every `<ssg>/` directory an `overview.md` — the entry point an agent reads first. It gives the reading order, including which root files apply unchanged. Its title reads `<Topic> (<SSG>) — entry point`, for example `Bookshop (Hugo) — entry point`.

**MUST NOT:** restate a base rule inside an SSG file for convenience.

**Why:** with one SSG the duplication is invisible. At four it is the main source of contradictory guidance, because only one copy ever gets updated.

**MUST NOT:** create `<ssg>/<name>.md` without a root `<name>.md`. If the first SSG file holds rules that apply to every SSG, the root file starts with those rules.

**Why:** without a base file, the first SSG's file becomes the base by default. Later SSGs then link to it for general rules, and those rules end up described in SSG-specific terms.

**MUST NOT:** create `<ssg>/<name>.md` when the SSG has nothing different to say. The `overview.md` reading order points at the root file instead.

**Why:** an SSG file with no real delta pads the reading path, and it tempts the next author to fill it by restating base rules.

**MUST:** use Astro's paths (`src/content/`, `src/data/`) when a root file needs a concrete example, and say in prose that the location is the SSG's. Each SSG's real paths and syntax go in its `<ssg>/` file.

**Why:** most sites are Astro. When another SSG's layout (`content/`, `data/`) or syntax stands in as the generic example, Astro agents copy the wrong paths.

Canonical example: `cloudcannon-configuration/collection-urls.md` owns placeholders, filters and troubleshooting; `cloudcannon-configuration/astro/collection-urls.md` covers only the glob-loader `slug` quirk and the `trailingSlash` rule, and links back in its first line.

### SSG directories never depend on each other

**MUST NOT:** link from one SSG's files to another SSG's files. An `<ssg>/` file links only to root files and to the same SSG's files in other skills. `npm run check` enforces this.

**Why:** a link from one SSG to another means a general rule is stuck in an SSG file, and the linked-to SSG has become the base file by default. The test: deleting any one `<ssg>/` directory must not break another SSG's guidance.

**Common miss:** the same problem from the root side — a root file that links into one SSG's file for a general rule. Root files link into `<ssg>/` only to route, such as a table listing each SSG side by side.

### Framework directories are a shared layer

React, Vue and Svelte are not SSGs, but several SSGs render each of them: its own SSG (Next.js for React), and Astro, through components and islands. A `<framework>/` directory holds the rules shared by every SSG that renders that framework. SSG files link to it as they link to root files. The per-SSG coverage rules and the README matrix don't apply to it.

Today only `cloudcannon-visual-editing` has framework directories, because `@cloudcannon/editable-regions` has an entry point per framework. Elsewhere, framework-shaped rules have so far been SSG rules: routing, MDX setup and connectors differ per SSG.

**MUST:** put a rule in `<framework>/` only if it holds in every SSG that renders that framework. A rule for one SSG goes in that SSG's directory; a rule for every framework goes in the root file.
**Why:** the framework file sits on several SSGs' reading paths. A rule true only in Next.js reads as a React rule, and gets applied to React islands in Astro.

**MUST NOT:** create a `<framework>/` directory in another skill until a rule there holds for two SSGs that render the framework. Until then, the rule is the one SSG's delta.

**MUST NOT:** give a framework directory an `overview.md`. Agents reach it from an SSG's reading order, never as an entry point.
**Why:** `check-links` treats any directory with one as an SSG directory, and fails the SSG files' links into it.

**MUST NOT:** link from a framework file into an SSG directory or another framework directory. `npm run check` enforces this.
**Why:** the SSG file knows which framework it renders; the framework file must not need to know which SSGs render it, or every new SSG has to edit it. A link to another framework means a shared rule is stuck in one framework's file.

### Shared scripts take SSG conventions as arguments

**MUST NOT:** hardcode one SSG's paths or conventions — an output directory, a sitemap filename, a content folder — in a script that runs on every SSG. Take the location as an argument, and have the doc that runs the script tell the agent how to find it on the site.

**Why:** a guessed convention works on the SSG it was written for and fails silently on the rest, and every new SSG adds another case to the list. The agent can see the site; the script can't.

**MUST NOT:** tell the agent to edit a script in `<skills-dir>` to fit a site. That directory is shared by every site and replaced on update. Site-specific values go in the site: as arguments in a file the site commits (`package.json`), or in a site-owned file the script reads (`translate-site-skip-fields.json`).

A script for one SSG only (`audit-astro.sh`) may use that SSG's conventions. Name it after the SSG and say so wherever the skill lists its scripts.

### Leave per-site implementations to the agent

**MUST NOT:** grow a shared script's flags and fallbacks to cover the different ways sites implement the same thing — how sitemaps are split, how menus are stored. Keep the script to what is the same on every site. For the rest, write the requirements in the doc that runs the script, and have the agent write the step for the site it is on.

**Why:** every variant adds a flag for the agent to choose and for us to maintain, and the list of variants never ends. The agent can read how this site does it and write a few lines that fit; the requirements keep the result consistent. A list of names or paths a script needs per site goes in a site-owned file, not in the script.

### The CloudCannon build is for editing first

**MUST:** write rules about the CloudCannon build so they apply to every site. Each migration produces that build for editing, whether or not CloudCannon also hosts the live site. When a rule applies only to sites CloudCannon hosts, start it with that condition: "When CloudCannon hosts the site, …".

**Why:** CloudCannon is a CMS first, and its hosting is optional and static only. A rule written as if CloudCannon always hosts the site gets skipped on sites hosted elsewhere, or pushes a server-dependent site onto static hosting.

### Every skill belongs to one of three tiers

**MUST:** pick the tier before creating a skill. It fixes the name, the entry shape, and whether the skill keeps state.

| Tier           | What it is                                                        | Named                   | Keeps state                     | Example                  |
| -------------- | ----------------------------------------------------------------- | ----------------------- | ------------------------------- | ------------------------ |
| **Journey**    | Long, multi-phase, run once against a site                        | Verb-first              | Yes — `.cloudcannon/migration/` | `migrate-to-cloudcannon` |
| **Capability** | One CloudCannon feature; delegated to, or entered directly        | `cloudcannon-<feature>` | No                              | `cloudcannon-snippets`   |
| **Operation**  | Short, symptom- or task-driven, against a site that already works | Verb-first              | No                              | `translate-site`         |

The full list of skills and their tiers is in [ARCHITECTURE.md § Skills by tier](ARCHITECTURE.md#skills-by-tier).

**Why:** the tiers have genuinely different shapes — a journey needs phase gates and handoff notes, an operation needs a symptom table and an exit. Choosing the tier first stops an operation from growing migration scaffolding it will never use.

### Troubleshooting lives with the capability it is about

**MUST:** put symptom → cause → fix tables in the owning skill's `troubleshooting.md`, with SSG-specific rows in `<ssg>/troubleshooting.md`.

**MUST NOT:** create a general troubleshooting skill that owns rules. A front door that only dispatches to the owning skill is fine; one that explains fixes is not.

**Why:** a fix explained away from the rule it belongs to is a second copy of that rule. This is "One canonical source per rule" (below) applied to the repo layout rather than to prose.

### SKILL.md holds routing and always-apply rules

**MUST:** every section of `SKILL.md` is either routing — when to use, when not to use, where to go next — or a rule that every task through the skill needs, such as "download the schemas before writing any key". Everything else goes in a deep-dive.

**Why:** `SKILL.md` is read in full every time the skill triggers. Its length is fine as long as every line is relevant on most paths; situational rules make every task pay for them. Agents also often act on the entry file without following its links, so a rule every task needs must not be one link away.

**MUST:** a rule that lives in `SKILL.md` is owned there. Deep-dives link to it and do not restate it.

**MUST:** include `## When to use`, `## When not to use`, and a `## Contents` table. See [SKILL.md entrypoint shape](#skillmd-entrypoint-shape) for the full structure.

**Why:** `SKILL.md` is matched against the user's request before anything else is read. Skills here share vocabulary — configure, collection, content, build — so anti-triggers are the cheapest defence against routing to the wrong skill, and they only work if every skill carries them.

**Review on every addition.** When you add to `SKILL.md`, check the new content and the section it lands in against the first rule: is it routing, or a rule that most tasks through the skill need? If not, it belongs in a deep-dive, however short `SKILL.md` is. If it is, it stays, however long `SKILL.md` gets.

**MUST NOT:** shorten passing content to make `SKILL.md` smaller — no wider tables, terser prose or merged rules. The cost of `SKILL.md` is irrelevant lines, not total length.

**When `SKILL.md` feels long,** that is a reason to recheck every section against the first rule, not to compress it. If every section passes, the length is correct.

### Design for the reading path, not the file

**MUST:** judge the cost of a change by what an agent reads for a task — `SKILL.md`, then `overview.md`, then the files the path sends it to — not by the length of any one file.

**Why:** a long file read only when its condition applies costs nothing on every other path. A short file on every path costs every time. Irrelevant text in context is what makes output worse, not total size.

| Kind           | What it holds                                       | Read                          | Length                                    |
| -------------- | --------------------------------------------------- | ----------------------------- | ----------------------------------------- |
| Rule file      | MUST rules, Why lines, decision tables              | Front to back, on the path    | Short — every line competes for attention |
| Reference file | Lookup tables, key lists, worked examples, symptoms | Searched, when a link says to | Can be long — agents look up one row      |

**MUST:** label every link in a router or `overview.md` with the condition for reading it ("when an array holds objects"), not only its topic.

**Why:** a condition lets an agent skip the file when it doesn't apply. A topic label invites reading it just in case.

### Add a rule for verified behaviour an agent would get wrong

**MUST:** ground every new rule in how the tool actually behaves — a failure seen in a run or a user report, or behaviour confirmed in the tool's source or a test. Add it when an agent would plausibly get it wrong without being told, not for every case that could go wrong.

**MUST:** before adding a rule, check whether an existing rule already covers it, or is wrong, vague or contradicted on the point. If one is, edit it instead of adding a new one.

**MUST NOT:** carry rules, examples or names from one template into a shared file. Write the rule in terms any site would recognise. No theme, customer or test-site names anywhere in a shipped skill, including example strings, asides and "tested on" notes.

**Why:** each rule competes for the agent's attention with every other rule on the path. Contradictions do more damage than length, because the agent has to guess which one is current.

**Prune:** when you touch a "common mistakes", gotcha or invalid-keys table, delete rows that came from one template and rows current models get right without being told.

### Adding a new SSG

**MUST:** start from each skill's root files, not from an existing `<ssg>/` directory. For each root file, write `<ssg>/<name>.md` only if the new SSG differs; otherwise list the root file in the SSG's `overview.md` reading order.

**Why:** copying an existing `<ssg>/` directory reproduces that SSG's file layout and any general rules still stuck inside it. Starting from the root files makes every SSG file a real delta.

**MUST:** cover every skill that already has an `<ssg>/` directory for another SSG, or defer it and give it a dash in the README matrix. Then check the skills that have none, in case the new SSG's templates, content or build differ where earlier SSGs didn't.

`cloudcannon-bookshop` gets an `<ssg>/` directory for any SSG whose sites use Bookshop, including one where Bookshop has no engine and only generates structures. That directory is the home for the SSG's migration guide.

**MUST:** test each SSG file against real sites built with that SSG before it ships. A delta written only from the SSG's docs is a guess.

**MUST:** when the SSG renders React, Vue or Svelte, list that framework's files in each `overview.md` reading order where the skill has them. Then check the new SSG files for rules the framework file already owns, and for rules that hold in Astro's components of that framework too; the first become links, the second move into the framework file.

Then:

- Add a row to the SSG table in each affected `SKILL.md`, and `Contents` rows for the new files where the skill lists `<ssg>/` files
- Add a column to the table in [migrate-to-cloudcannon/SKILL.md § Cross-references for known pitfalls](skills/migrate-to-cloudcannon/SKILL.md#cross-references-for-known-pitfalls)
- Grep the `SKILL.md` frontmatter `description`s for an existing SSG's name, and add the new SSG to each that names SSGs; those names drive skill matching
- Grep the skills' root files for an existing SSG's name, and add the new SSG wherever each SSG has its own entry, such as the build commands in `migrate-to-cloudcannon/handoff.md`
- Add a column to the coverage matrix in [README.md](README.md#ssg-coverage)
- Add the SSG to `keywords` in `.claude-plugin/plugin.json`
- Add the new files to the file map in [ARCHITECTURE.md](ARCHITECTURE.md#file-map)
- Run `npm run check`

### Adding a new framework

**MUST:** add a framework directory only for a framework that `@cloudcannon/editable-regions` registers, with its own entry point. A framework without one is handled per SSG, as Astro handles Solid.

Then:

- Create `<framework>/visual-editing-reference.md` with the registration function and the `EditableRegions` export, as the existing framework files do. Add other sections only as the placement rule in [§ Framework directories](#framework-directories-are-a-shared-layer) allows
- Add the framework to the per-framework lists in [cloudcannon-visual-editing/visual-editing-reference.md § React, Vue and Svelte components](skills/cloudcannon-visual-editing/visual-editing-reference.md#react-vue-and-svelte-components) and [§ Whole-page framework sites](skills/cloudcannon-visual-editing/visual-editing-reference.md#whole-page-framework-sites--the-editableregions-root), and to the `Contents` table in `SKILL.md`
- Add its renderer and its component map to the Astro files, if Astro renders it
- Add the framework's own SSG through [§ Adding a new SSG](#adding-a-new-ssg); that is most of the work
- Add the new files to the file map in [ARCHITECTURE.md](ARCHITECTURE.md#file-map)

## Writing style

### Core rules

- **Front-load the rule, defer the reason.** First sentence states the rule imperatively. Second sentence (or a `**Why:**` line) explains. No multi-paragraph preambles before a rule.
- **One canonical source per rule.** If a rule appears in 2+ files, one file owns it and the others link. Summary tables in `SKILL.md` entrypoints link to deep-dives; they do not re-explain.
- **One canonical source per list.** Don't write out a list of skills, files or SSGs that the repo or another doc already holds. Point to that source, or state the rule that produces the list ("every skill with an `<ssg>/` directory"). A copied list goes stale the next time something is added. Supported SSGs are listed in the [README coverage matrix](README.md#ssg-coverage), and inside a skill in its `SKILL.md` SSG table; wherever SSGs appear side by side, use the matrix's column order.
- **No source line numbers or internal paths.** State the behaviour, not where it lives in a dependency's source. Line numbers and paths like `next/dist/...` change with every release. When a reader needs the origin, name the package and its public API.
- **Commands must not rely on a glob matching.** zsh aborts a command whose glob matches nothing (`ls middleware.*`). Use `find -name`, or quote the pattern when the command expands it itself (`grep --include='*.md'`).
- **Tables for if/then logic.** Any prose shaped like "if X do Y; if Z do W" becomes a table with columns for condition, action, and (if useful) reason or when-to-use.
- **A table cell holds a sentence at most.** A cell that needs a paragraph is a section disguised as a table — write it as a section, and link to it from the table if needed.
- **Checklists for procedures.** Imperative bullets starting with a verb — `Run`, `Verify`, `Remove`, `Add`. No narrative intros ("First, let's…", "Now we need to…").
- **MUST / MUST NOT for critical rules only.** Rules where getting it wrong breaks the site or the migration get a `**MUST**` or `**MUST NOT**` callout at the top of their section. Pointers, preferences and defaults are plain prose. When everything is MUST, nothing stands out.
- **State claims to the best of our knowledge.** No "[untested]" or "unverified" caveats. If a claim isn't solid enough to state plainly, cut it.
- **Include a `**Why:**` when the rule isn't self-evident.** **Why:** the reason lets agents judge edge cases the rule didn't anticipate; without it, rules get over- or under-applied. If the reason is genuinely obvious from the rule, skip it.

### SKILL.md entrypoint shape

`SKILL.md` is the first file an agent reads. It must answer three questions fast: when does this skill apply, when does it not, and where do I go next. It links to deep-dives; it does not re-explain them.

Minimum structure:

```markdown
---
name: <skill-name>
description: <one-line description — used for skill matching, so be specific>
---

# <Skill title>

<One- or two-sentence scope statement.>

## When to use

- <concrete trigger>
- <another trigger>

## When not to use

- <anti-trigger — prevents over-application>

## Contents

| File             | Covers         |
| ---------------- | -------------- |
| [foo.md](foo.md) | <what's in it> |
| [bar.md](bar.md) | <what's in it> |
```

**MUST NOT:** restate a rule that lives in a deep-dive. Link to it instead.
**Why:** duplication drifts — when the rule changes in one place but not the other, agents can't tell which is current.

### Gotcha skeleton

Every gotcha in a `*-gotchas.md` file (and every decision section elsewhere) follows this shape:

```markdown
## <Rule stated imperatively>

**MUST / MUST NOT:** <one-line rule>
**Why:** <one-line reason — often a failure mode or past incident>

<minimal code example, if applicable>

**Common miss:** <optional — what agents get wrong here>
```

If a gotcha doesn't fit this shape, that's usually a sign it's two gotchas.

### Anti-patterns

Do not write:

- Long narrative intros ("Let's look at how CloudCannon handles…"). Delete them. The heading is the intro.
- Justification paragraphs after a rule. If the reason is load-bearing, it's a `**Why:**` line. If it isn't, cut it.
- Reference material as prose. Exhaustive lists of attributes, options, or variants go in a table.
- The same rule re-explained in multiple files. Pick one home; the rest link.
- Multi-clause checklist bullets ("Verify X and also Y and remember Z"). One check per bullet.
- Emoji decorations (✅ ❌ 🎉). MUST/MUST NOT and plain prose do the job.

### When you're not sure

If you can't decide between prose and a table: if a future reader will need to scan for a specific case, it's a table. If they need to read it once end-to-end to understand the concept, prose is fine — but keep it short.

If you're adding a new rule and it feels like it belongs in three places: write it in one, and add one-line pointers from the others. Resist the urge to inline it "for convenience."
