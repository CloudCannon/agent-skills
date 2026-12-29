# Orchestrating a migration

How the main agent runs a migration: it orchestrates, and each phase runs in a subagent. Read this before Phase 1.

**Why:** a migration reads dozens of docs and touches most of the site. In one context, later phases (especially Phase 4) recall earlier decisions through a long backscroll and quality drops. Subagents keep the orchestrator's context small; they are not there for speed.

## Roles

**Orchestrator** (the main agent):

- Talks to the user. Subagents don't.
- Dispatches one subagent per phase, in order, and tracks one task per phase (or chunk).
- Reads this file, `SKILL.md` and each subagent's return. Reads a phase doc or note only when it needs it to answer the user or check a readiness row.
- Never does phase work itself. A fix found while checking goes back to a subagent.

**Phase subagent**:

- Owns one phase, or one chunk of one when the phase is split — see [§ Splitting a phase](#splitting-a-phase).
- Reads its phase docs per [reading-order.md](reading-order.md), does the work, tracks the phase's checklist items, and writes the phase note — see [SKILL.md § Per-phase workflow](SKILL.md#per-phase-workflow).
- May hand lookups or parts of its own phase to helper subagents. It still owns the phase note, never talks to the user, and never verifies its own phase: a helper it dispatches doesn't count as a verifier. Only a verifier the orchestrator briefs checks a readiness row ([§ Verification](#verification)).

**Host without a subagent tool:** the orchestrator runs each phase itself, in order, with the same notes, gates and checklists.

**User rules about agents:** when the user's instructions ask for approval before launching agents, ask once before Phase 1: name the phases and say each runs in its own subagent. Once approved, dispatch without asking again.

**Orchestrator dispatched as a subagent:** the caller's brief stands in for the user. Its approval covers the phase subagents, and blocking questions go back to the caller in the return. Non-blocking questions don't stop the run: take each default, and list every open question with the default taken in the final return, so the caller can raise them with the user.

## Dispatch brief

Give each subagent:

- The skills directory and the detected SSG
- The phase (and chunk scope, if any) and the docs to read first
- The notes to read as input — `audit.md` and every earlier phase note
- The note to write, and when to stop: the phase's row in [SKILL.md § Phase handoff readiness](SKILL.md#phase-handoff-readiness) is met
- The answers the user has already given that bear on this phase
- Environment constraints and actions refused in earlier phases (an `ignore-scripts` npm setting, a denied command), with the workaround or "none". A subagent never retries an action another agent was refused
- The return format below

## Return

At most 10 lines:

- Status: done, blocked, or stopped on a question
- Path of the phase note
- Files changed outside the phase's scope, and why
- Blocking question, if any
- Count of open questions recorded in the note

## Questions for the user

**Blocking** — the phase can't go on without the answer (a framework upgrade, moving files the user may object to): the subagent stops and returns the question. The orchestrator asks the user, then continues the same subagent with the answer so its context stays intact. Dispatch a new subagent with the answer in its brief only when the host can't resume one.

**Non-blocking** — the phase doc recommends a default: the subagent takes the default, records the question under **Open questions** in its note, and keeps going. The orchestrator raises open questions with the user at the end of the phase. A changed answer goes back to the subagent that owns that phase's files.

## What runs when

- One subagent per phase, in order. The next phase starts only once the current phase's readiness row is verified.
- A phase splits into chunks only per [§ Splitting a phase](#splitting-a-phase).
- Nothing runs in parallel. Phases and chunks share `cloudcannon.config.yml`, layouts, component registration and the build output.
- A step outside the five phases, such as a scrape before Phase 1 or [`make-site-multilingual`](../make-site-multilingual/SKILL.md) and [`translate-site`](../translate-site/SKILL.md) after Phase 5, runs as its own subagent. It writes its own note in `.cloudcannon/migration/`, and a fresh verifier checks it against its own skill's checklist (such as [`make-site-multilingual/setup.md` § Checklist](../make-site-multilingual/setup.md#checklist)). Run post-migration steps after the user's Phase 5 checks in CloudCannon, unless the user asks to batch them.

## Working files

Keep files that phases share but the site doesn't need — the parity baseline, build logs, downloaded schemas, scripts — in `.cloudcannon/migration/`, beside the phase notes. The audit gitignores every working file there and keeps the notes tracked — see [audit.md § Site-wide facts](audit.md#site-wide-facts). Record each file's path in the note of the phase that wrote it. A later phase writes its own files under new names, never over an earlier phase's.

Keep the folder at handoff. The user needs the baselines and logs if a check in CloudCannon fails; the handoff tells them to delete it once they've signed off.

## Verification

The agent that did a phase never verifies it. A fresh verifier subagent checks each phase, or each chunk, against its readiness row and checklist, and returns pass or fail per item. It doesn't redo or re-review the work. On a host without a subagent tool, the orchestrator verifies against the same rows.

Failures go back to the subagent that did the work — continued if the host allows, otherwise a new one briefed with the failure list. Then verify again with a fresh verifier.

## Splitting a phase

One subagent per phase is the default. Split a phase into chunks only when it's too big for one subagent, such as a site with a very large content set. Tell the user the chunk list before dispatching. Chunks run one at a time and write to the phase's one note. The first chunk sets the patterns the rest follow — collection URLs, shared structures, snippet configs, the editable-regions setup — and records them under **Decisions and why**.

## Repetition → script

After migrating 2 entries of the same shape, write a throwaway script for the rest. 23 hand-conversions of the same article shape is wasted tokens and an error multiplier. Grep the variants of the shape across every file before writing it, and make it safe to run twice: a pattern that seems uniform usually has a few spaced or one-off forms a literal replace breaks.
