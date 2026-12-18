---
name: weekly-tierlist
description: Weekly review of wow-companion's WoW Forever dungeon tier list — scans balance patches / hotfixes and the reference tier lists published since the last review, moves specs in wow-companion/frontend/src/features/tierlist/data.ts when the evidence is solid, records the review in updates.ts (shown to players as « Revue du … »), runs the frontend checks and opens or updates a single PR labelled wow-companion — or does nothing when nothing moved. Republishes the MR preview artifact when the PR opens and the prod preview artifact once it is merged. Use when the weekly-tierlist routine fires, or when asked to "revoir la tier list", "mettre à jour la tier list donjons", "run weekly-tierlist".
---

# Weekly tier list review (wow-companion)

Run from the repo root. The routine fires Thursday evening (Paris) so a PR is ready before the
weekend. Everything below is done in one session, unattended: never stop to ask a question —
when something is ambiguous, take the conservative option (keep the current tier) and say so in
the PR body and the recap.

wow-companion is the **only** maintained copy of the tier list. The claude.ai artifacts are
previews of the review PR and of `main` (Step 6), never a source.

## Routine entry point

This file is the single source of truth for the weekly pass; the routine's prompt is only a
stub, so every rule lives here (and gets reviewed in PRs). The stub must do just four things,
because they happen before this file can be read:

1. attach the repo if it isn't cloned yet (`add_repo`, owner `clementbrunel`, repo
   `my-ai-tools`, access `push`), `cd` to its root;
2. start from an up-to-date `main`;
3. if `.claude/skills/weekly-tierlist/SKILL.md` is missing on `main`, do nothing else and
   finish with a one-line message saying so;
4. otherwise read this file and apply it in full, unattended (Step 7 defines the final message).

Don't add rules to the stub: put them here.

## Files

- `wow-companion/frontend/src/features/tierlist/data.ts` — the ranking. Per spec: `t` = tier
  kept for dungeons (S > A > B > C), `m` / `a` / `p` = the three source ratings shown in the app
  (Mobalytics, Axeetech average of Mobalytics + wow.gg, Playhub — `—` when a source doesn't rank
  the spec; Mobalytics may use `D`), `why` / `plus` / `moins` = the French explanation.
  `ROLE_TABS[].sources` holds the reference URLs (with their publication date in the label) and
  `sub` / `sourcesNote` the per-tab explanation.
- `wow-companion/frontend/src/features/tierlist/updates.ts` — review history, newest first.
  `UPDATES[0]` drives the banner « Revue du … : N changements depuis le … » and the ▲ ▼ N badges.
  `UPDATES[0].date` is therefore also **the date of the previous review** at the start of a pass.
- Tests: `updates.test.ts` checks that `UPDATES[0].changes` matches `data.ts` (`to` equals the
  spec's `t`, removed specs are gone, `from !== to`, note not empty) and that dates are strictly
  newest first.

## Step 1 — Baseline

1. `git fetch origin && git checkout main && git pull`.
2. Note `UPDATES[0].date` (last **merged** review) and the current `t` / `m` / `a` / `p` of every
   spec.
3. Look for an open PR whose head branch is `wow-companion/tierlist-review`
   (`gh api "repos/clementbrunel/my-ai-tools/pulls?state=open&head=clementbrunel:wow-companion/tierlist-review"`).
   If one exists, this pass **continues it** (Step 5); its unmerged review entry is the one to
   amend, and "since the previous review" still means since `UPDATES[0].date` on `main`.
4. Run the prod preview catch-up (Step 6c) now, from `main`.

## Step 2 — Scan the sources

Read pages with the web tools available in the session (WebSearch, WebFetch or the web-fetch
agent); `curl` to most websites is blocked by the sandbox. A page only seen as a search snippet
is a lead, not a read source — say so if you rely on it.

1. **Balance changes since the previous review.** Search for WoW Forever patch notes, hotfixes
   and class tuning posts dated after `UPDATES[0].date` (queries like « WoW Forever hotfixes »,
   « WoW Forever patch notes », « WoW Forever class tuning », in English and French). Prefer
   Blizzard's own pages (news site, official forums / blue posts); a site relaying them counts
   only if it links the official post. For each change, note: spec(s) hit, buff/nerf, size, and
   whether it matters **in dungeons** (AoE / cleave, threat on packs, mana over chained pulls,
   group healing) rather than only single target.
2. **Reference tier lists.** Re-open every URL in `ROLE_TABS[].sources`. For each: has it been
   updated since its date in the label? Read the current rating of every spec. If a source
   page is gone or unreachable, keep the old ratings and say so.
3. **New sources.** Note any new, reputable tier list (dungeon-specific ones especially) found
   during the search. Don't swap a reference source on your own: list the candidate in the PR
   body / recap. A new source may be **added** to a tab's `sources` only if it is dungeon-focused,
   dated, and from a site that already publishes WoW Forever guides — at most one per pass.

## Step 3 — Decide what moves

A spec's `t` changes only with solid evidence, and by **one tier at a time** per pass:

- **Move** when (a) at least two of the three reference sources moved the spec in the same
  direction, or (b) an official patch/hotfix clearly changes its dungeon performance (e.g. a
  large AoE buff/nerf, a threat rework for a tank, a mana change for a healer), backed by at
  least one source or a precise patch note.
- **Don't move** on a single source changing its mind, a rumour, a datamine, a « nerf
  attendu » not yet shipped, or single-target-only changes. Keep the dungeon weighting described
  in each tab's `sub` (AoE and cleave weigh more than single target).
- A spec **enters** the list (`from: null`) only when it becomes a real option in a source; it
  **leaves** (`to: null`) only if the spec no longer exists in the game. Both are rare — explain
  them in the PR body.
- When in doubt, keep the tier and mention the doubt under « À surveiller » in the PR body.

Source ratings (`m` / `a` / `p`) and source dates are refreshed to what the pages say now,
even for specs whose `t` doesn't move — but **only together with at least one tier move**. A
pass where only source letters changed opens no PR; list those refreshes in the recap so they
ride along with the next real move.

**Nothing moved → stop here**: no branch, no commit, no PR, no new entry in `updates.ts`, no MR
preview (the Step 6c catch-up still runs). Go to Step 7 and say « rien n'a bougé ». (If last week's review PR is still open, leave it as is.)

## Step 4 — Edit data.ts and updates.ts

1. **`data.ts`**: update `t` for each moved spec, refresh `m` / `a` / `p`, rewrite `why` (and
   `plus` / `moins` when the patch changes them) so the card explains the current tier. Update
   the source labels' dates in `ROLE_TABS[].sources` when a source was refreshed. Keep French,
   keep the existing tone (short sentences, English ability name in parentheses after the
   French one the first time).
2. **`updates.ts`**: prepend one `TierUpdate`:
   - `date`: today (YYYY-MM-DD, Paris);
   - `summary`: one or two French sentences for players saying what changed in the game or the
     sources (« Le hotfix du 10 décembre réduit les dégâts de zone du Givre ; Playhub et
     Mobalytics ont mis à jour leurs listes. »);
   - `patches`: the official patch / hotfix pages used (`label` in French with its date, `href`);
   - `changes`: one entry per spec whose `t` changed — `tab`, `id`, `label` (« Givre (Mage) »),
     `from`, `to`, and a one-sentence French `note` saying why.
   **`summary` and `note` are shown to players**: never mention internal details (repo,
   routine, PR, artifact, Claude, « classement initial »…). Write them as a short changelog for
   someone who plays the game.
3. If continuing an open review PR (Step 1.3), **amend its entry instead of adding a second
   one**: set its date to today, merge this week's changes into it (a spec that moves back to
   its tier on `main` is removed from `changes`; a spec that moves twice keeps the `main` tier
   as `from`), rewrite `summary` to cover both weeks, and append the new patch links.

## Step 5 — Check, commit, push, PR

1. **Branch**: `wow-companion/tierlist-review`. If its PR is open, check it out and **merge**
   `origin/main` into it (no rebase, no force-push). If the branch exists but its PR was merged
   or closed, restart it from `origin/main`.
2. **Checks** (all must pass; never skip, disable or delete a test to get green):
   ```bash
   cd wow-companion/frontend && npm ci && npm run build && npm test
   ```
   A failure in `updates.test.ts` usually means `changes` and `data.ts` disagree — fix the data,
   not the test.
3. **Commit**: `wow-companion: tier list review (YYYY-MM-DD)`, body = the list of moves
   (`Givre (Mage) A → B: …`).
4. **Push**: `git push -u origin wow-companion/tierlist-review`.
5. **PR** (create it if none is open, otherwise update its title/body), title
   `wow-companion: revue tier list du <date FR>`, body:
   - **Ce qui a bougé** — table: spé, onglet, avant → après, raison, sources (links);
   - **Patchs pris en compte** — official links, with dates;
   - **Sources relues** — each reference URL, its date, « mise à jour » / « inchangée » /
     « inaccessible »; source letters refreshed;
   - **À surveiller** — moves considered but not made, and why (single source, nerf announced
     not shipped, doubt…); candidate new sources;
   - **Checks** — the commands run and the last lines of their output;
   - **Aperçu** — link to the MR preview, filled in by Step 6a.
   Then apply the `wow-companion` label as described in `.claude/skills/github-issue-pr/SKILL.md`
   (in the same turn, and confirm it in the API response:
   `gh api -X POST repos/clementbrunel/my-ai-tools/issues/<n>/labels -f "labels[]=wow-companion"`).

## Step 6 — Previews (claude.ai artifacts)

Two artifacts, both owned by the user:

| Artifact | Shows | Updated |
|---|---|---|
| **MR preview** https://claude.ai/artifact/UmnnqiyMrSYnHKrotFHpr8 | the review PR's head — opens on the tier list, title « Tier list — aperçu MR #N » | every time the review PR is opened or updated (Step 6a) |
| **Prod preview** « WoW Forever Companion — aperçu » https://claude.ai/artifact/DEzwBBEYfUWX66fNujzNsf | the whole app as on `main` | when the review PR is merged (Step 6b), and as a catch-up (Step 6c) |

**How to build and publish** (no CDN needed). `npm run build:preview` can't run here: its
icon/map/persos scripts download from Blizzard's CDN, blocked from the cloud sandbox. But those
files don't change with the tier list, and the prod artifact already hosts them. So:

1. `.claude/skills/weekly-tierlist/prepare-preview.sh review <pr> <scratch>/preview` (or
   `prod <scratch>/preview`) — builds the JS/CSS bundle from the checked-out commit, stages the
   page, latin fonts and a `preview-version.json` (`{commit, built}`), and prints
   `{page, files}`: the local files to publish.
2. On an update, files left out of `files` are **kept**, so the `icons/*`, `maps/*` and
   `persos/*` already published stay in place — nothing to send for them. Only if the target's
   listing (`Artifact` action `list`, `scope: "files"`) lacks `icons/*` (the MR preview needs
   them; maps and persos are optional there), add them to `files` as server-side copies from
   the prod preview: `"icons/icons-0.json": {"artifact": "<prod url>", "path": "icons/icons-0.json"}`.
3. `Artifact` action `read` on the target url (required once per session before publishing to
   it), then publish: `file_path` = the staged `index.html`, `url` = the target artifact,
   `files` = the map from steps 1–2, `label` = `main <short sha>` or `MR #<n> <short sha>`.
   Old hashed bundle files stay too; they are harmless (the page only loads the names it
   references). Verified on 2026-12-14: prod preview republished this way, 134 files, icons/maps/persos kept.
4. If a spec entering the list uses an icon that isn't in the prod artifact's `icons/*.json`, it
   shows without icon in the preview — say so in the PR body (« icône à ajouter avec
   `npm run build:preview` en local »). Never try to reach the CDN another way.

If a publish fails (tool unavailable, refused), carry on: say it in the PR body and the recap.

### 6a — On opening or updating the review PR

Right after Step 5, from the review branch: build in `review` mode with the PR number and
publish to the **MR preview**. Put the link in the PR body under **Aperçu**:
« Aperçu de cette MR : https://claude.ai/artifact/UmnnqiyMrSYnHKrotFHpr8 (commit `<sha>`) ».

Then subscribe the session to the PR (`subscribe_pr_activity`, owner `clementbrunel`, repo
`my-ai-tools`, the PR number) so its merge wakes this session for Step 6b.

### 6b — When the review PR is merged

When the session is woken by the merge of the review PR: `git fetch origin && git checkout
main && git pull`, build in `prod` mode, publish to the **prod preview**, then unsubscribe from
the PR. If the PR was closed without merge, only unsubscribe. Final message for that wake-up:
one line, « Aperçu prod mis à jour (commit `<sha>`) » or the failure and its cause.

### 6c — Catch-up at the start of every pass

The merge wake-up can be missed (session reclaimed, merge done long after). So at the start of
every pass, right after Step 1 and **even if nothing moves this week**: read the prod
artifact's `preview-version.json` (`Artifact` action `read`, `path: "preview-version.json"`). If
it is missing, or its `commit` is not the latest commit of `origin/main` touching
`wow-companion/frontend` (`git log -1 --format=%H origin/main -- wow-companion/frontend`, then
`git merge-base --is-ancestor <that commit> <preview commit>` must succeed), rebuild from
`main` in `prod` mode and republish the prod preview. Mention it in the recap.

## Step 7 — Final message

Checklist before the final message (mention in the recap anything left undone):

- [ ] Patch notes / hotfixes since `UPDATES[0].date` searched, official pages preferred.
- [ ] Every reference URL re-opened (or reported unreachable).
- [ ] Every move backed by the Step 3 rule; doubts listed under « À surveiller ».
- [ ] `summary` / `note` written for players, no internal details.
- [ ] Checks run and green; PR created/updated with its `wow-companion` label confirmed.
- [ ] MR preview republished and linked in the PR; session subscribed to the PR (6a).
- [ ] Prod preview checked against `main`, republished if behind (6c).

The session's last message is the recap sent as notification. Short, in French: the PR link
and the MR preview link, the list of moves since the previous review (« Givre (Mage) A → B »,
…) — or « rien n'a bougé, pas de PR » — whether the prod preview was caught up, the source
letters refreshed without a move (if any), and anything that could not be done (source
unreachable, preview not republished, push refused…) with its cause. No narration of the steps.
