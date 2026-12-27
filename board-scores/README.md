# board-scores

« Feuille de scores » : PWA to note the scores of board and card games, one graphic theme per game. First game: Odin
(Helvetiq), then Sea Salt & Paper (Bombyx); the « Autre jeu » sheet covers any other game. UI in French.

Plain HTML/CSS/JS, no build; one vendored library (`public/vendor/htm.js`). Views are `html` tagged templates that create DOM
nodes (`public/dom.js`): never use `innerHTML`. The same `public/` folder serves two places:

- **PWA** (installable, offline): copied by `showcase-deploy.yml` to https://clementbrunel.github.io/scores/ on every push to
  `main` that touches it. Games stay in the browser's `localStorage`.
- **claude.ai artifact**: `npm run build:artifact` inlines the same files into `dist/artifact.html`; games are also saved in the artifact's database (`window.claude`). It cannot be
  installed as a PWA because the artifact frame forbids service workers.

A game edited on two devices is merged round by round (`public/merge.js`); when that is impossible, both versions are kept.

The PWA and the artifact do not share their data: « Copier les parties vers un autre appareil », on the home screen, moves games across.

```bash
npm run dev   # http://localhost:4180
npm run stamp # after any change in public/: new version for installed apps
npm test      # merge rules, precache list, version and manifest
npm run build:artifact   # → dist/artifact.html
```

## Adding a game

1. An entry in `GAMES` (`public/app.js`): players, targets, `sens` (`bas` = lowest total wins), rules reminder.
2. A `.t-<id>` theme in `public/style.css`.
3. A backdrop in `BACKDROPS` and a player piece in `PIECES`. Drawings are original, never the publisher's artwork.
4. Scoring that is more than an addition goes in `public/rules.js`, with tests.

Any new file must be added to `FILES` in `public/sw.js` (checked by the tests). Never rename the fields of a saved game.
Sea Salt & Paper's expansions are optional per game: `options` lists them, and a round keeps its event card (`ev`, `garde`).
Fonts are self-hosted from `@fontsource` (SIL Open Font License).
