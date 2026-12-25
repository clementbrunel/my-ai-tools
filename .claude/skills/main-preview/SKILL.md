---
name: main-preview
description: Keeps the claude.ai "aperçu de main" artifacts of the personal projects (my-money-hub, wow-companion, showcase, claude-inbox, cbl-media-droid — list in projects.json) in step with the main branch, so progress can be checked visually without any backend. Use when the main-preview routine fires (on a merged PR into main, or its weekly catch-up), after a frontend PR of one of those projects is merged, or when asked to "mettre à jour les aperçus", "republier l'aperçu de main", "run main-preview".
---

# Previews of `main`

Clément follows the visual progress of his personal projects through claude.ai artifacts that
always show what `main` looks like. The list lives in `projects.json` (same folder): one entry per
project with the folder to watch, the artifact (slug, url, title), the publish mode and what the
smoke test checks. `not_covered` says why the other sub-projects have no preview.

An artifact is a preview, never a source: no real account, IBAN, amount or personal data ever goes
into it (my-money-hub runs on fictitious data, see below).

## When it runs

One routine, « Aperçus de main (tous projets) », with two triggers:

- **GitHub event** `pull_request.closed`, base branch `main`, is merged `true`, labels one of
  `my-money-hub`, `wow-companion`, `showcase`, `claude-inbox`, `cbl-media-droid`: the preview follows each merge. The run's clone
  starts on the PR's head commit, so switch to `main` first. Only the project(s) named by the PR's
  labels are processed.
- **Schedule**, Sunday 22:47 (Paris): catch-up of every project, in case a webhook was dropped
  (GitHub events have hourly caps).

## Catch-up (routine or on demand)

Run from the repo root, on an up-to-date `main` (`git fetch origin main && git checkout main &&
git pull`; in a shallow clone, `git fetch --depth=200 origin main` first so `merge-base` works).
Then, **for each project of `projects.json`, independently** (a failure on one never stops the
others):

1. Last commit that matters: `git log -1 --format=%H origin/main -- <watch>`.
2. Published commit: `read_file` on the artifact (slug), path `preview-version.json`
   (`{commit, built}`). If it exists and `git merge-base --is-ancestor <last commit> <published
   commit>` succeeds, the project is up to date: note « à jour » and go to the next one.
3. Otherwise build: `.claude/skills/main-preview/prepare-preview.sh <id> <scratchpad>/preview-<id>`
   — it prints `{page, files, commit}`. `<scratchpad>` is the absolute path of the session's
   scratchpad directory: `publish_files` only attaches files from there or from the repo folder,
   and refuses the rest of `/home/user` and `/tmp`.
4. Smoke test the staged folder through a local `python3 -m http.server` (not `file://`) with
   Playwright: no page error, and each check listed in the project's `smoke`. If it fails, do not
   publish this project; note why.
5. Publish with `publish_files`: the project's slug, `base_version` from `get_artifact` (and
   `shared_live` if its read mode is not `owner`), `mode` = the project's `publish_mode`,
   `files` = `index.html` + every entry of `files` with `as` = its key, `label` = `main <short
   sha>`. Never pass `title` (keeps it).
   - `replace` (my-money-hub, showcase, claude-inbox, cbl-media-droid): drops the old hashed bundles.
   - `patch` (wow-companion): **must** stay patch — `icons/`, `maps/` and `persos/` are not
     rebuilt here (Blizzard CDN blocked) and only survive because they are not removed.

## Adding a project

Give it a static build that runs without backend (relative paths, hash routing, mocked API if
needed), publish it once to a new artifact, then add an entry to `projects.json` and a `case` to
`prepare-preview.sh`. Remove it from `not_covered`.

## my-money-hub specifics

`npm run build:preview` (in `my-money-hub/frontend`) sets `VITE_PREVIEW=1`:

- `src/api/axios.ts` swaps the axios adapter for `src/preview/mockApi.ts`, which answers every
  `/api` call from `src/preview/mockData.ts` (writes stay in memory until reload);
- `vite.config.ts` builds to `dist-preview/` with relative paths and redirects
  `react-router-dom` to `src/preview/router.ts` (BrowserRouter → HashRouter), so the app code
  stays untouched;
- `src/main.tsx` shows the `PreviewBadge`.

**When a PR adds or changes an API call, it must update `mockApi.ts` / `mockData.ts` in the same
PR**, otherwise the preview shows « Pas de donnée d'aperçu pour … ». A normal build never
includes the mock.

## wow-companion specifics

The bundle is the same as the weekly tier list routine's prod preview
(`.claude/skills/weekly-tierlist/prepare-preview.sh prod`, see that skill's Step 6). This
routine is the only one that publishes the prod preview: the weekly tier list routine only
updates its MR preview, and its merged review PRs (labelled `wow-companion`) trigger this one.

## Final message

Short, French, one line per processed project, **always ending with the artifact link**
(`artifact.url` in `projects.json`), whatever the status:
« my-money-hub : mis à jour (commit `<short sha>`) <url> », « wow-companion : à jour (commit
`<published short sha>`) <url> », « showcase : échec — <cause> <url> ». Never collapse the
message into a single « Aperçus à jour » line: list every processed project with its link even
when nothing moved.
