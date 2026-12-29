---
name: release-tool
description: Release a sub-project of the my-ai-tools monorepo (tag + GitHub release) so that GitHub's auto-generated "Source code" archive contains only that tool's directory. Use when asked to "faire une release", "release X", "publier la version X.Y.Z", "tagger cbl-log", or to cut a tagged release of any sub-project.
---

# Releasing a sub-project

GitHub's "Source code (zip / tar.gz)" is a `git archive` of the tagged commit and honours
`export-ignore` from the `.gitattributes` **of that commit**. To ship only one tool's sources, the
tagged commit must carry a `.gitattributes` ignoring everything else. `main` must not keep it
(it would break the next release of another tool), so it is added then reverted on the same branch.

Tag convention: `<tool>-vX.Y.Z` (e.g. `cbl-log-v1.0.0`). The tool's own workflow
(`.github/workflows/<tool>.yml`, e.g. `cbl-log.yml`) builds and publishes on that tag; if the tool has
none, the tag alone is the deliverable — say so.

**cbl-media-droid is simpler**: its workflow makes the restricted commit, the tag and the release itself when a new
`versionName` reaches `main`. Do step 1, wait for the `main` build, check the release, then go to step 9: no release
PR, no tag to push.

## Merge mode (ask first)

**Before anything else, at the start of every release request, ask the user** (AskUserQuestion) who
merges the PRs of this release. The answer applies to this release only; never carry it over to the
next one, never assume it.

- **Manuel (default, recommended option)**: Claude opens the PRs and hands them over; the user merges.
  Steps below that say "merge" mean "wait for the user to merge, then continue".
- **Auto**: Claude merges the PRs of this release itself, without further confirmation (version-bump
  PR, release PR, showcase PR), once the guardrails hold:
  - all required checks are green (`pull_request_read` → checks); if red or pending, wait/fix, never
    merge on red, never skip or disable a check;
  - no unresolved review comment or requested change, PR not draft, no merge conflict;
  - merge method per PR: version-bump PR → the repo's usual method (squash); **release PR → merge
    commit, always** (step 7); showcase PR → squash;
  - merge only PRs opened by this release run, never anything else;
  - after each merge, check the merge landed on `main` before the next step (the tag target must be
    in `main`'s history);
  - on any doubt or failure (CI red twice, conflict, ambiguous state), stop and fall back to manual:
    tell the user what is blocking.
  Report in the hand-over which PRs were auto-merged and with which method.

If the user gave no answer or an unclear one, treat it as **Manuel**.

## Steps

1. **Version bump + changelog first, merged.** The tool's version (package.json files, lockfile, any
   hardcoded version, README/status) is bumped through a normal PR, which also adds the
   `## [X.Y.Z] — YYYY-MM-DD` section to `<tool>/CHANGELOG.md` (see **Changelog** below); merged into
   `main`, CI green (in Auto mode, Claude merges it once green). Check this before anything else
(after the merge-mode question); stop and say so if not. Check the notes with
   `node .claude/skills/release-tool/release-notes.mjs <tool> X.Y.Z`.
   **cbl-log (stable release only, not a beta):** the same PR also refreshes the download table of
   `cbl-log/README.md` (5 last stable versions, GitHub's `download_count` per asset) with
   `cd cbl-log && node scripts/download-stats.mjs --write`, and commits the README change. If the
   GitHub API fails (rate limit, network), say so and leave the table as is: never block a release on it.
2. `git fetch origin main`, then create `release/<tool>-vX.Y.Z` from `origin/main`.
3. `node .claude/skills/release-tool/gen-gitattributes.mjs <tool>` then commit **A**:
   `<tool>: archive restricted to <tool>/ for vX.Y.Z`.
4. Check: `git archive HEAD | tar -t | cut -d/ -f1 | sort -u` must list only `<tool>`.
5. Tag **A**: `git tag <tool>-vX.Y.Z` and `git push origin <tool>-vX.Y.Z`. This triggers the release.
   In a cloud session the tag push is refused: see **Cloud session** below.
6. `git revert --no-edit HEAD` (commit **B**), push the branch, open a PR labelled `<tool>`
   (see the `github-issue-pr` skill).
7. **Merge the PR with a merge commit — never squash or rebase**, otherwise commit A (the tag target)
   would not be in `main`'s history. Manual mode: say it explicitly when handing the PR over.
   Auto mode: merge it yourself with `merge_pull_request` (`merge_method: "merge"`) once checks are green.
8. Follow the workflow run and report the release URL once published.
9. **Update the showcase** for the released tool (see **Showcase** below) — a separate PR labelled
   `showcase`, once the release is published. Never skip this step silently: if nothing changes,
   say why in the hand-over. Auto mode also covers merging this PR (checks green, squash).

## Cloud session (push restricted to the session branch)

In a Claude Code cloud session, the proxy only lets `git push` reach the session's own branch
(`claude/...`): pushing a tag or a `release/...` branch fails with HTTP 403, and writes through the
GitHub API (refs, blobs, commits) are refused too. Opening, labelling and merging PRs still works.
Don't try to get around it; adapt the steps instead:

- **Step 1**: the version-bump PR comes from the session branch.
- **Steps 2-6**: build commits A and B **on the session branch**, not on `release/...`. Bring it up to
  date with `git merge origin/main` (never force-push: a squash merge of the bump PR makes the branch
  diverge), `git cherry-pick`/create A, check the archive, `git revert` → B, push, open the release
  PR from the session branch. Its diff with `main` must be empty.
- **Tag**: the user pushes it. Give the full SHA of A and **one command per `bash` block** (a
  multi-line block or `&&` chain may not run as is on their side):
  `git fetch origin main`, then `git tag <tool>-vX.Y.Z <sha-A>`, then `git push origin <tool>-vX.Y.Z`.
  The tag can be pushed before or after the release PR is merged, as A is on the remote branch either way.
- **Step 7**: merge the release PR with a merge commit as usual (Auto mode: once checks are green),
  then check A is an ancestor of `origin/main`.
- **Steps 8-9** unchanged once the user says the tag is pushed; the showcase PR also comes from the
  session branch (merge `origin/main` into it first).

## Changelog

The release notes are **written, not generated**: `--generate-notes` lists every merged PR of the
monorepo by title, branch-style prefixes and author, which is noise for a user (cbl-log shows the
notes in its in-app update dialog). The tool's workflow publishes the release with
`release-notes.mjs <tool> <version>` (the `## [X.Y.Z]` section of `<tool>/CHANGELOG.md`, up to the
next `## `) and fails when the section is missing or empty.

Writing the section:
- Source: `git log --no-merges --format='%h %s' <tool>-v<previous>..origin/main -- <tool>/` — only
  commits touching the tool, so work on other sub-projects (even in the same PR) never leaks in.
- One bullet per change **the user can see**, in French, in their words (what they can now do / what
  is fixed), not the commit title. Group related commits into one bullet.
- Leave out: version bumps, release / `.gitattributes` commits, reverts of unpublished work, CI,
  dependency bumps, tests, recette runs, refactors without visible effect, docs.
- No branch names, PR numbers, commit hashes, authors or links. Plain `- ` bullets; `**bold**` and
  `` `code` `` are fine (stripped in the app dialog), no tables or images.
- A breaking change (major bump) says what the user has to do.
- Newest version on top. Keep the header paragraph of the file.

The section then reads the same in the GitHub release, the in-app dialog and the repository.

## Showcase

`showcase/` is the public catalogue page (https://clementbrunel.github.io), driven by the `apps`
array in `showcase/src/apps.ts` and deployed on every push to `main` touching `showcase/**`. A
release is the moment its card goes stale, so check it every time:

- **Tool has an entry** (`id` = the tool's directory, e.g. `prono-core`, `ai-env-manager`): reread it
  against the new `CHANGELOG.md` section and update what the release makes wrong or incomplete,
  in **both FR and EN**:
  - `description` / `headline`: a headline feature of this version that a visitor should know about;
  - `tags`: stack changes (new framework, language, platform);
  - `kind`: status change (e.g. "bientôt open source" → "open source", "bêta" → "en ligne");
  - `links`: add / fix the download, release or repo link when the release makes one public
    (e.g. `https://github.com/clementbrunel/my-ai-tools/releases/tag/<tool>-vX.Y.Z` or the latest
    release page); never link to the private monorepo;
  - `progress`: move or remove the bar if the release completes the work it tracks.
  Keep the tone of the existing cards (short, visitor-facing, no version numbers or changelog
  wording). Run `cd showcase && npm ci && npm run build` before opening the PR.
- **Tool has no entry**: don't add one on your own — mention in the hand-over that the tool isn't
  on the showcase and ask whether it should be (a new entry also needs a scene component, see
  `showcase/README.md`).
- **Nothing to change** (e.g. a bug-fix release): no PR, but say so in the hand-over.

## Beta (pre-release) of cbl-log

cbl-log offers pre-releases to users who chose the **Bêta** update channel (Configuration ›
Canal de mise à jour); the **Stable** channel never sees them. To publish one, e.g. to test a release
on a real machine before everyone gets it:

- Version `X.Y.Z-beta.N` (semver; `-rc.N` works too), `X.Y.Z` being the next stable version. Same
  steps as above, with tag `cbl-log-vX.Y.Z-beta.N` and branch `release/cbl-log-vX.Y.Z-beta.N`; the
  workflow publishes a GitHub **pre-release** whenever the version has a `-` suffix.
- Changelog: a `## [X.Y.Z-beta.N] — YYYY-MM-DD` section (required by `release-notes.mjs`). When the
  stable `X.Y.Z` ships, its section sums up all the betas; the beta sections may then be removed.
- The version bump PR may be skipped for a beta (the workflow takes the version from the tag), but
  then the app's "Notes de version" window will not know the beta: prefer bumping.
- Showcase: never updated for a beta.
- A beta tester is moved to `X.Y.Z` as soon as it is published (it sorts after every `X.Y.Z-beta.N`),
  on either channel.

## Redoing a release

If the tag already exists (e.g. first made without this filter): delete the GitHub release
(`gh release delete <tag> --yes`), the remote tag and the local tag, only after the new branch is
ready, then run the steps above. Confirm with the user before deleting a published release.
