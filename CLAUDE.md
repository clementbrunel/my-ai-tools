# CLAUDE.md

Monorepo of small CLI tools for Claude Code / AI environment inspection.

## Structure

Each tool lives in its own subdirectory with its own `package.json`, `src/`, and `README.md`.

| Directory         | Tool             | Description                                                     | Status |
|-------------------|------------------|-----------------------------------------------------------------|--------|
| `ai-env-manager/` | `ai-env-manager` | Scans, diagnoses, and manages a Claude Code project's AI setup (MCP servers, context, hooks, tool updates, install catalogue, post-install verification, Claude → Mistral migration) | active |
| `mistral-chat/`   | `mistral-chat`   | Interactive CLI REPL for enterprise Mistral via browser cookies | deprecated |
| `mottaret-watch/`  | `mottaret-watch`  | Python cron (GitHub Actions) — scrapes rental availability, emails alerts | deprecated |
| `prono-core/`      | `prono-core`      | Full-stack World Cup 2026 betting app (Java/Spring + React)              | active |
| `my-house/`        | `my-house`        | Home Assistant setup (NAS Docker or Pi 3B+ HAOS) + Somfy RTS/Zigbee      | wip |
| `my-money-hub/`    | `my-money-hub`    | Personal multi-bank/insurance account aggregator (Java/Spring + React), self-hosted alternative to Linxo | wip |
| `showcase/` | `showcase` | Static FR/EN catalogue page promoting my public apps (BienvenueBébé, prono-core, cbl-log, ai-env-manager, Forever Companion, CBL Scores, CBL Media Droid) — Vite + React; cards driven by `src/apps.ts` | active |
| `cbl-log/` | `cbl-log` | Real-time Windows log viewer, modern customizable BareTail replacement with rolling-file support (Electron + TypeScript + React) — v2.0.0, see `cbl-log/docs/` | active |
| `wow-companion/` | `wow-companion` | WoW Forever companion PWA (tier list, talent calculator, world map, characters via Blizzard armory) — React/Vite PWA + Java/Spring Boot backend | wip |
| `spec-merger/` | `spec-merger` | Merges a project's Word spec with its JWAY JXML source into a single editable, version-tracked markdown (Java/Spring Boot + React + Postgres) | active |
| `claude-inbox/` | `claude-inbox` | Chrome extension (MV3, TypeScript) adding a cross-project « waiting for you » inbox to the Claude Code web app — reads only what the page already loads, stores locally | wip |
| `cbl-media-droid/` | `cbl-media-droid` | Minimal Android TV app browsing the photos and videos of a USB drive with the remote (Kotlin, built by GitHub Actions) | active |
| `board-scores/` | `board-scores` | Board game score sheet, one theme per game (Odin, Sea Salt & Paper, Flip 7, 7 Wonders) — installable PWA (Vite + React), one folder per game, served at clementbrunel.github.io/scores/ by `showcase-deploy.yml`, also published as a claude.ai artifact | active |

Personal (non-tool) helpers live in `perso/`: `perso/card-toolkit/` builds printable cards from AI-generated images
(text added via HTML, never in the image). Generated/personal content goes in `perso/projets/`, which is git-ignored.

## Language

Code, comments, identifiers, commit messages and PRs are in English in every sub-project, even when the UI is in French. Talk to the user in French.

## Per-tool context

Each tool has its own `CLAUDE.md` (commands, pitfalls) that points to its README; stay in the tool's directory unless asked otherwise. Dev ports 3001/8091 are shared by `my-money-hub` and `spec-merger`.

## Adding a new tool

1. Create a new directory: `mkdir my-new-tool && cd my-new-tool`
2. Add `package.json`, `tsconfig.json`, `src/`, `README.md`
3. Add a row to the table above and in the root `README.md`

## GitHub issues & PRs

Every issue/PR gets a label matching the sub-project directory it belongs to (`ai-env-manager`,
`mistral-chat`, `mottaret-watch`, `prono-core`, `my-house`, `showcase`, `wow-companion`, `claude-inbox`, `cbl-media-droid`, `board-scores`) so work stays filterable by tool in
this monorepo. See `.claude/skills/github-issue-pr/` for the convention and how to apply it.

## Secrets

Les `.env` réels des apps déployées (`prono-core`, `my-money-hub`, `spec-merger`,
`mottaret-watch`) vivent sur le NAS et ne sont jamais committés. Pour en garder une
copie versionnée sans les exposer en clair, voir `docs/secrets.md` (chiffrement
sops + age, script `scripts/secrets.sh`).

## Weekly dependency routine

A Claude routine fires every Friday at midnight (Paris) and runs `.claude/skills/weekly-deps/`:
one tested patch/minor PR per sub-project, majors listed in the `📦 Dépendances — tableau de bord
hebdo` issue, and a review of ai-env-manager's catalogue. The perimeter (which sub-projects, which
checks) is edited in `.claude/skills/weekly-deps/scope.json`.

## Weekly tier list routine

A Claude routine fires every Thursday evening (Paris) and runs `.claude/skills/weekly-tierlist/`:
it scans WoW Forever balance patches and the reference tier lists, updates wow-companion's dungeon
tier list, records what moved since the previous review (shown in the app) and opens one PR
labelled `wow-companion` — or nothing when nothing moved. wow-companion is the only maintained copy
of the tier list.

## Main preview routine

A Claude routine fires on every PR merged into `main` labelled `my-money-hub`, `wow-companion`,
`showcase`, `claude-inbox` or `cbl-media-droid` (plus a Sunday-night catch-up) and runs `.claude/skills/main-preview/`: for each project listed in
`.claude/skills/main-preview/projects.json` (my-money-hub, wow-companion, showcase, claude-inbox, cbl-media-droid), when `main` moved
in its watched folder, it rebuilds the static preview bundle and updates the project's « aperçu de
main » artifact, so progress can be checked visually. A my-money-hub PR that changes an API call also
updates `my-money-hub/frontend/src/preview/`.

## Releasing a sub-project

Tag `<tool>-vX.Y.Z` via `.claude/skills/release-tool/` so GitHub's "Source code" archive contains only
that tool's directory (temporary `.gitattributes` export-ignore on the tagged commit, reverted on `main`).
Each release request starts with a question: merges stay manual (default) or **auto mode** (Claude
merges the release's PRs itself once checks are green).
Release notes are the `## [X.Y.Z]` section of `<tool>/CHANGELOG.md`, written by hand in the version-bump
PR (user-facing changes only), never GitHub's generated PR list.

## Common commands (per tool)

```bash
cd ai-env-manager
npm install       # install deps
npm run build     # TS → dist/
npm run dev       # build + run
npm start         # run dist/index.js
```

Tests exist in some tools (`npm test` in ai-env-manager and cbl-log, Maven/Vitest in prono-core and my-money-hub); check each tool's own `CLAUDE.md`/README.
