# Setup

Prerequisites, what `cloudcannon dev` does, and how to build a site for it.

## Prerequisites

| Need            | Install                     | Notes                                                                                                                                               |
| --------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node            | —                           | 24+ (the current LTS)                                                                                                                               |
| CloudCannon CLI | `npm i -g @cloudcannon/cli` | `dev` needs **no** login — it never calls the API                                                                                                   |
| The site's SSG  | —                           | The version the site pins. For Hugo, check before starting — [Calling a pinned Hugo](../migrate-to-cloudcannon/hugo/audit.md#calling-a-pinned-hugo) |

Where a global install is not possible, `npx @cloudcannon/cli dev` works, as does a local
install plus `PATH="$PWD/node_modules/.bin:$PATH"`. Give the `npx` form in a handoff: the user
needs nothing installed globally.

## What `cloudcannon dev` does and does not do

**MUST build the site yourself, and rebuild it after every change.**
**Why:** `cloudcannon dev <dir>` serves `<dir>`. It never runs the SSG build or any step
around it. Serving a directory nothing is regenerating
gives the user an editor whose saves reach disk and then appear to vanish.

```sh
cloudcannon dev _site --port 10101
```

| Flag                             | Default     | Notes                                                           |
| -------------------------------- | ----------- | --------------------------------------------------------------- |
| `--host`                         | `127.0.0.1` | Bind address only                                               |
| `--port`                         | `10101`     | Fails if the port is taken; it never falls back to another      |
| `--live-sync` / `--no-live-sync` | on          | Push disk changes and rebuild notices into the app over SSE     |
| `--app-sync` / `--no-app-sync`   | on          | Accept writes from the app. With it off, every POST returns 403 |
| `--verbose`                      | off         | Log every request — method, path, status, duration              |

The two sync flags work in opposite directions:

| Flag          | Direction  | On (default)                                                                    | Off                                                                                        |
| ------------- | ---------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `--app-sync`  | app → disk | Every editor change is written to the source file straight away                 | Every write returns `403 App sync is disabled` — use it for look-around or review sessions |
| `--live-sync` | disk → app | A file edited on disk updates in the open editor; a rebuild reloads the preview | The editor keeps the old values and the preview doesn't reload, until the page is reloaded |

**MUST:** have the user commit or stash before an editing session, and review with `git diff` after.
**Why:** with app sync on, there's no save or review step — each edit reaches disk as it's made, even a value that fails input validation. Writes also normalise whitespace (front matter spacing, the trailing newline), so expect whitespace-only diffs alongside the real ones.

The positional output path must resolve **inside** the current directory, and the source root is
always the working directory — there is no `--source` flag. Run it from the repository root.

### A site in a monorepo

With the config at the repository root (one site in the repository), run `cloudcannon dev sites/marketing/dist` from the root; nothing below applies.

The editor reads `cloudcannon.config.*` only from the root of the directory `dev` starts in, and `dev` has no configuration path option. A site whose config sits in its own folder ([monorepos.md](../cloudcannon-configuration/monorepos.md)) writes its paths from the repository root, so neither directory works on its own: from the root there is no config, and from the site folder no path resolves.

1. **Copy** the site's config to the repository root: `cp sites/marketing/cloudcannon.config.yml cloudcannon.config.yml`.
2. **Run** `cloudcannon dev sites/marketing/dist` from the repository root.
3. **Delete** the root copy when the session ends.

**MUST NOT:** commit the root copy.
**Why:** every site in the repository without a configuration path reads a root config as its own.

There is no build flag. When one lands, it replaces everything below and
[scripts/](scripts/README.md) with it.

## Build commands

**MUST detect the build with the CLI rather than by looking for config files.**
**Why:** `cloudcannon configure detect-build-commands` is the product's own detection, it knows
every SSG the CLI knows, and it reports why it chose each answer. A second table of config
filenames maintained here would silently drift from it.

```sh
cloudcannon configure detect-build-commands
```

```json
{
  "build": [{ "value": "npm run build", "attribution": "found in your `package.json` file" }],
  "output": [{ "value": "dist", "attribution": "most common for Astro sites" }]
}
```

Take the first suggestion for each, after checking its SSG and output folder against the site's
`package.json`: the CLI can misplace a site (any path containing `/config/` counts towards Hugo). Where the site disagrees, `cloudcannon configure detect-ssg`
shows the scores behind the guess — but the user's own `package.json` script is the better answer
whenever there is one. Build with that script, not the bare SSG command: generators and
post-build steps live in it, so it matches what CloudCannon runs. See
[`cloudcannon-configuration` § Build and install commands](../cloudcannon-configuration/build-commands.md).

If the site has `.cloudcannon/prebuild` or `postbuild` files, a local build skips them. Tell the
user, and see [build-commands.md § `.cloudcannon/` hook files](../cloudcannon-configuration/build-commands.md#cloudcannon-hook-files)
for moving them into the build script.

There is no `paths.output` key in `cloudcannon.config.yml`; the output directory is not readable
from there.

## Isolating editor behaviour

To find out how the editor treats one piece of config, markup or CSS, reproduce it on a minimal static site rather than the full build.

- Create a gitignored folder in the project with a `cloudcannon.config.yml`, one content file, and an `_site/` folder of hand-written HTML.
- Copy in only the config, markup and CSS under test.
- Run `cloudcannon dev _site --port <free port>` from that folder.
- Change one thing per variant, and compare the variants.
- Delete the folder when done.

**Why:** a static page has no client router, rebuilds instantly, and rules out the site's other CSS and scripts as the cause. Hosted-only behaviour still needs the hosted site — see [SKILL.md § When not to use](SKILL.md#when-not-to-use).

## Rebuilding on change

Two routes, and the user picks:

| Route       | Run                                                                             | When                                                                                                  |
| ----------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Manual**  | The build command again, in a second terminal                                   | The default. Testing visual editing, slow builds, or a post-build step that rewrites the output       |
| **Watched** | [`watch-build.mjs`](scripts/README.md) with `--watch` for each source directory | Following edits that editable regions don't re-render: source-editor content, data, templates, styles |

Either way the preview reloads itself once the output directory changes — see
[dev-server-api.md § Events](dev-server-api.md#events). Nothing needs to restart, and the manual
route needs no script at all.

A rebuild reloads the whole preview, which replaces the in-place re-render editable regions do
after each edit. With a watcher running, every save in the Visual Editor triggers that reload, so
stop it while testing visual editing.

Every rebuild costs the whole build script, which is seconds to minutes when a post-build step
rewrites the whole output — the Rosey pipeline from
[make-site-multilingual](../make-site-multilingual/SKILL.md), say. On those sites, prefer the
manual route.

**MUST NOT replace the build command with the SSG's own watch build.** Two reasons:

- A watch build never cleans its output directory, so a renamed or deleted page leaves its old
  file behind and the server keeps serving it.
- A watch build runs only the SSG, so every step the `build` script chains around it — search
  indexing, output rewriting — never runs on later saves.

## Ports

| Port    | What                                                                                 |
| ------- | ------------------------------------------------------------------------------------ |
| `10101` | Dev server: the CMS app, the `/__api` surface, and the built site, all on one origin |

Override with `--port`.

**MUST NOT treat a healthy response on the port as proof the site is yours.**
**Why:** `/__api/details` answers with `siteName` — the project directory's basename, titleized —
and a relative `outputDir`. Two projects can answer identically, and a whole session can be spent
measuring someone else's site. Start the server on a port you chose, and if it fails because the
port is taken, move to another one rather than stopping a server you did not start.

## Running in a container or sandbox

- **Nothing can be installed globally.** Install the CLI anywhere and run it through `npx`, or
  prepend `node_modules/.bin` to `PATH`.
- **`watch-build.mjs` uses recursive `fs.watch`.** On Linux that consumes inotify watches. It
  watches source directories only, not `node_modules`, but a low `fs.inotify.max_user_watches`
  can still bite — use the manual route there.
