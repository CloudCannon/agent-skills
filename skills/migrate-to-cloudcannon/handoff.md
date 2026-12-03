# Handoff and verification

How to close a migration with the user: who tests what, when to stop, and what to ask for back. Read at the end of Phase 5, or whenever the user stops earlier at a milestone. The orchestrator closes with the user, from the phase notes and returns.

## Testing boundaries

| Check                                                                                        | Owner |
| -------------------------------------------------------------------------------------------- | ----- |
| Local build (`npm run build`, `hugo`, `npx @11ty/eleventy`, or whatever the project defines) | Agent |
| Builds, greps, small scripts, build output inspection (`dist/`, `public/`, `_site/`, `out/`) | Agent |
| Fidelity checks in CloudCannon (preview, inline edit, save-to-git)                           | Human |

The agent does not run heavy end-to-end testing in session. It uses `cloudcannon dev` itself only for the [round-trip check](content.md#round-trip-check) and to [isolate editor behaviour](../cloudcannon-dev-server/setup.md#isolating-editor-behaviour). Starting one **for the user** is a different act: it gives them the local CloudCannon they need to run the fidelity checks they own. See [`cloudcannon-dev-server`](../cloudcannon-dev-server/SKILL.md).

## When to close with the user

Close after a **meaningful chunk**, not every tiny edit. At minimum: when Phase 5 (Build and test) is done for a first full migration pass. If the user stops earlier (e.g. after configuration only), hand off at that milestone instead.

## What to say

Be direct and brief:

1. A short summary of what changed.
2. A checklist the user can run.
3. One clear ask for feedback.

Skip empty phrases ("let me know if you need anything"). Thanking them once for checking is fine.

## What to ask the user to verify

Each check names an element you found in the site's source or built output. Name editor UI only as these skills name it; otherwise describe the action without a UI label.

- **Local build** — the project's real build entrypoint, not a partial command. If it fails, paste the full error output (command, exit code, last ~30 lines of stderr).
- **Checks you already ran** — state them in one line so the user doesn't duplicate work.
- **Hydration errors**, when you had no browser — list the home page and one page per layout for the user to open on the SSG's dev server, and ask them to paste any console errors.
- **Build settings on a site already on CloudCannon** — when the migration changed the build command, install command or output path, give the user the new values to set before the next build. This includes values changed after a failed first build: `.cloudcannon/initial-site-settings.json` is read only when the site is created — see [configuration.md § Build settings](../cloudcannon-configuration/configuration.md#build-settings).
- **The live site is hosted elsewhere** — tell the user the CloudCannon site is for editing. Its editor previews the CloudCannon build, so images appear unoptimised when that build turns optimisation off. When the site needs a server, also tell them the live site stays on a host that runs its server features, and that those features show their editing fallbacks in the editor — see [server-features.md](../cloudcannon-configuration/server-features.md).
- **CloudCannon (human)** — confirm in the hosted environment. On a client-routed site (Nuxt, SvelteKit), send every Visual Editor check there: local `cloudcannon dev` shows the site's own 404 in the preview — see [troubleshooting.md § Serving](../cloudcannon-dev-server/troubleshooting.md#serving).
  - Inline text regions can be edited in the preview on representative pages
  - Image regions open the image picker
  - Array regions show add/remove/reorder controls where arrays were wired
  - Cross-file editables (`@file`, shared partials) update the intended source file
  - Saved changes land in the expected files in git
  - For each file the [round-trip check](content.md#round-trip-check) left for the user, a save from the Content Editor after a one-word edit shows only that word changed in the body's git diff

Close by telling the user that `.cloudcannon/migration/` keeps the working files, such as build logs, for comparing against if a check fails, and that they can go once the user has signed off.

## What to ask the user to send back

Concrete signals: the exact command run, CloudCannon build log snippets if the remote build failed, the page URL and what they clicked if the editor misbehaved, or a short description of what differs from expected.

## Iteration

End with one line that invites the next pass — when they've run those checks, reply with any failures or odd behavior.
