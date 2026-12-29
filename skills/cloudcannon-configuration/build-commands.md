# Build and install commands

CloudCannon builds a site by running its install command, then its build command, then uploading
the output directory. Everything the site needs to build — generators, data fetching, search
indexing, output rewriting — belongs in one of those two commands.

## The build script

**`package.json` names each step, and `build` runs all of them in order:**

```json
{
  "scripts": {
    "generate:theme": "node scripts/generate-theme.js",
    "fetch:data": "node scripts/fetch-remote-data.js",
    "index:search": "pagefind --site dist",
    "build": "npm run generate:theme && npm run fetch:data && astro build && npm run index:search"
  }
}
```

**`build_command` is `npm run build`.** It's the same command a developer runs locally, in CI, or
on any other host. That gives one build that runs the same everywhere and can be tested locally
before it reaches CloudCannon. It is also what `cloudcannon configure detect-build-commands`
suggests.

Named scripts keep the chain readable and let each step run on its own while debugging. Where a
step outgrows a one-liner, move it into a Node script (`node scripts/build.mjs`) rather than
growing the chain.

## Where each step goes

**The deciding question is what the step reads, not what it produces.**

| The step reads                        | Where it goes                         | Examples                                                                                                            |
| ------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Source content in the repository      | `build`, before the SSG               | Generating a stylesheet from a theme data file; fetching remote data into local files; bundling assets              |
| The built output                      | `build`, after the SSG                | Indexing built HTML for site search; rewriting markup or URLs in the output; generating extra pages from built ones |
| Nothing — it prepares the environment | `install_command`, before the install | Configuring a package manager or private registry                                                                   |

**Common miss: "search indexing" lands on both sides.** An index built from source content
(Markdown, data files) runs before the SSG. A tool that crawls the built HTML runs after it,
because the HTML does not exist until then: `astro build && pagefind --site dist`.

**MUST:** chain a step that reads the output after the SSG with `&&`. Never run the two in parallel (`&`, `npm-run-all --parallel`, `concurrently`).
**Why:** a parallel step reads the output while the SSG is still writing it, and indexes a partial or stale site.

A pipeline that rewrites or multiplies the whole output is the same shape and runs after the SSG.
The Rosey pipeline, which regenerates the build as a per-locale tree, is one example: see
[make-site-multilingual § Phase 4](../make-site-multilingual/setup.md#phase-4-make-the-site-rosey-ready-the-pipeline).

## A site in a subfolder

Both commands run from the repository root, and `output_path` is relative to it. For a site in a subfolder, change into the folder in each command and give the output path from the root — see [monorepos.md § Build settings](monorepos.md#build-settings).

## The install command

`install_command` is the package manager's install (`npm ci`) plus anything that must happen before
dependencies install, for example `npm config set @scope:registry https://… && npm ci`. Where a
committed `.npmrc` can express the same setting, prefer it and keep the install command plain.

## Package manager

Detect it from the repository, in this order:

1. `package.json` `packageManager` (`"pnpm@10.4.1"`) names the manager and its exact version.
2. The lockfile: `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, or `bun.lock` / `bun.lockb`.
3. For Yarn, `.yarnrc.yml` marks Yarn Berry (2+); its `yarnPath` points at the committed release the project runs.

| Manager      | `install_command`                             |
| ------------ | --------------------------------------------- |
| npm          | `npm ci`                                      |
| pnpm         | `pnpm install --frozen-lockfile`              |
| Yarn classic | `yarn install --frozen-lockfile`              |
| Yarn Berry   | `yarn install --immutable`                    |
| Bun          | `npx bun@<version> install --frozen-lockfile` |
| No lockfile  | `npm i`                                       |

Use this table over `cloudcannon configure detect-build-commands`, which suggests a bare install such as `yarn` that doesn't hold the lockfile.

Any `yarn` on the path honours a committed `yarnPath`, so a Yarn Berry site needs `.yarnrc.yml` and the release under `.yarn/releases/` committed, and nothing else.

**MUST:** pin the package manager's version so CloudCannon installs with the version used locally. Set `packageManager` in `package.json` to that exact version. For pnpm, also run that version in `install_command`: `npx pnpm@<version> install --frozen-lockfile`, and in `build_command` when a script calls `pnpm` again, such as a workspace's filtered build (`npx pnpm@<version> --filter <package> build`). For npm, run that version the same way: `npx npm@<version> ci`.
**Why:** CloudCannon preinstalls npm, pnpm and Yarn, at versions that may differ from the site's. A different pnpm major can reject the lockfile or block dependency build scripts the local version ran.

CloudCannon doesn't preinstall Bun, so run its pinned version through `npx` in both commands: `npx bun@<version> install --frozen-lockfile` and `npx bun@<version> run build`. The `bun` npm package downloads its binary in an install script, so a committed `.npmrc` with `ignore-scripts=true` breaks it, and a machine with that setting can't run it locally either.

Don't rely on Corepack in `install_command` (`corepack enable`, `corepack pnpm`): Node 25 and later don't ship it. The `npx pnpm@<version>` form works on every Node version.

## Node version

| The site has                       | `build.node_version`                                                                                              |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `.nvmrc` or `.node-version`        | `"file"`; CloudCannon reads the version from it                                                                   |
| `package.json` `engines.node` only | The major of the local `node -v` when the range allows it, otherwise the range's lowest major (`">=20"` → `"20"`) |
| Neither                            | Unset, which builds on CloudCannon's default, Node 22                                                             |

The version must also meet each minimum below. When the table gives a lower one, set `build.node_version` to the highest of them; when the site pins a lower one in `.nvmrc`, `.node-version` or `engines.node`, tell the user and recommend raising it there too. With `engine-strict=true` in `.npmrc`, the install fails when the build's Node is outside `engines.node`, as when `.nvmrc` sits below its minimum.

- The framework's minimum: `engines.node` of the installed version (`npm view <framework>@<version> engines`). Minor versions raise it, so read it for the exact version rather than the major
- The pinned package manager's own `engines.node` (npm 11 needs 20.17)
- Node 20.19, when the migration adds `@cloudcannon/editable-regions`

When the site has neither file, suggest the user adds an `.nvmrc` with the version they build with locally.

## Checks

- [ ] `npm run build` alone produces the complete output, including every generated file
- [ ] `build_command` is `npm run build` (or the package manager's equivalent)
- [ ] Anything that must run before install is in `install_command` or `.npmrc`
- [ ] `install_command` completes with no `node_modules` and an empty package store, using the pinned version
- [ ] For pnpm, every dependency build script the install lists is approved or denied (`allowBuilds`)

## Steps that write to source files

A build step can update files in the repository, such as a lockfile or generated data. Prefer
writing to the output when that's enough.

- **MUST** list the files in the `CLOUDCANNON_SYNC_PATHS` environment variable.
  **Why:** CloudCannon commits only those paths back to the repository.
- **MUST NOT** regenerate a file that editors also change. Read it first and keep their values, as
  the Rosey CloudCannon Connector's `write-locales` does with translations.
  **Why:** saving an edit triggers a build, and the step would overwrite the edit it was triggered by.

## Steps before the build MUST NOT rewrite tracked files

**MUST NOT** let a step that runs before the SSG (a theme or token generator, a config writer) overwrite a file that git tracks.
**Why:** the step runs on every rebuild in the `cloudcannon dev` loop and every local build, so the working tree shows a change nobody made, and it gets committed by accident or fights an editor's edit to the same file.

- **Write** the generated file to a path in `.gitignore` and import it from the tracked source, or
- **Make** the output deterministic and commit it, so a rebuild with unchanged inputs leaves the file byte-for-byte the same.

## `.cloudcannon/` hook files

**MUST NOT** add `.cloudcannon/preinstall`, `prebuild` or `postbuild` files, unless the user asks for one.
**Why:** CloudCannon runs these around its build, but nothing else does. A step in one of them is
skipped by a local build, CI and every other host.

If a site already has them, move their steps into the commands above (preinstall into
`install_command`, prebuild before the SSG, postbuild after it) and delete the files in the same
change. CloudCannon runs any hook file it finds, so leaving one next to a build script that does the
same work runs the step twice.

**Exception:** `npx @bookshop/generate` stays in `.cloudcannon/postbuild`. It needs
`_cloudcannon/info.json`, which CloudCannon writes into the output after the build command.
