---
name: main-preview
description: Keeps the claude.ai "aperçu de main" artifact of my-money-hub in step with the main branch — a static build of the frontend running on fictitious data (in-browser mock API), so progress can be checked visually without the backend. Use when the main-preview routine fires, after a my-money-hub frontend PR is merged, or when asked to "mettre à jour l'aperçu", "republier le mock de main", "run main-preview".
---

# Preview of `main` (my-money-hub)

Clément follows the visual progress of his personal projects through a claude.ai artifact that
always shows what `main` looks like. For my-money-hub it is:

| Artifact | Shows |
|---|---|
| « My Money Hub — aperçu de main » https://claude.ai/artifact/31qzHiP3ganmjR4yKsGPzY (slug `10507792-8382-423f-8e81-b3226f1a0a59`) | the frontend as on `main`, fictitious data, badge « Aperçu · données fictives · main <sha> » |

The artifact is a preview, never a source: no real account, IBAN or amount ever goes into it.

## How the preview build works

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

## Catch-up (routine or on demand)

Run from the repo root, on an up-to-date `main` (`git fetch origin main && git checkout main &&
git pull`).

1. Last commit that matters: `git log -1 --format=%H origin/main -- my-money-hub/frontend`.
2. Published commit: `read_file` on the artifact, path `preview-version.json` (`{commit, built}`).
   If it exists and `git merge-base --is-ancestor <last commit> <published commit>` succeeds,
   the preview is up to date: stop, final message « Aperçu à jour (main `<short sha>`) ».
3. Otherwise build: `.claude/skills/main-preview/prepare-preview.sh my-money-hub
   /home/user/mmh-preview` — it prints `{page, files, commit}`. Stage under `/home/user`
   (the publish tool refuses files under `/tmp`).
4. Publish with `publish_files`: slug above, `base_version` from `get_artifact`, `mode:
   "replace"` (drops the old hashed bundles), `files` = `index.html` + every entry of `files`
   with `as` = its key, `label` = `main <short sha>`. Never pass `title` (keeps it).
5. Before publishing, load the staged page once in Playwright through a local
   `python3 -m http.server` (not `file://`): no page error, the total « Patrimoine » shows, and
   if routes exist, `#/transactions` lists operations. If it fails, do not publish; say why.

Final message (short, French): « Aperçu de main mis à jour (commit `<short sha>`) » with the
artifact link, or « Aperçu à jour », or the failure and its cause.
